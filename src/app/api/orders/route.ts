import { rateLimit } from '@/lib/security/rate-limit';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { checkoutSchema } from '@/lib/utils/validation';
import {
  createAdminNotification,
  createCustomerNotification,
} from '@/lib/auth/audit';

export async function POST(request: Request) {
  const limited = rateLimit(request, 'orders:create', 10, 600000);
  if (limited) return limited;

  const admin = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();

  if (!admin || !supabase) {
    return NextResponse.json(
      {
        error:
          'Database Supabase belum dikonfigurasi. Lengkapi .env.local untuk membuat pesanan nyata.',
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid' }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Data checkout tidak valid' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Check QRIS settings
  const { data: qrisRow } = await admin
    .from('website_settings')
    .select('value')
    .eq('setting_key', 'qris_settings')
    .maybeSingle();

  const qrisConfig = (qrisRow?.value as {
    is_active?: boolean;
    expiration_minutes?: number;
  }) ?? { is_active: false, expiration_minutes: 1440 };

  // Validate products, server-side prices, and inventory availability
  const productIds = [...new Set(input.items.map((i) => i.productId))];
  const { data: dbProducts, error: prodErr } = await admin
    .from('products')
    .select(
      `
      id, name, price, discount_price, is_available, status,
      variants:product_variants(id, name, price_adjustment, is_available),
      inventory(id, variant_id, stock_quantity, reserved_quantity)
    `
    )
    .in('id', productIds);

  if (prodErr || !dbProducts) {
    return NextResponse.json({ error: 'Gagal memverifikasi produk' }, { status: 500 });
  }

  const productMap = new Map(dbProducts.map((p) => [p.id, p]));
  let subtotal = 0;

  const preparedItems: Array<{
    product_id: string;
    variant_id: string | null;
    product_name: string;
    variant_name: string;
    unit_price: number;
    quantity: number;
    subtotal: number;
    inventory_id: string | null;
    prev_reserved: number;
    stock_quantity: number;
  }> = [];

  for (const reqItem of input.items) {
    const prod = productMap.get(reqItem.productId);
    if (!prod || prod.status !== 'published' || !prod.is_available) {
      return NextResponse.json(
        { error: 'Salah satu produk tidak tersedia atau sudah tidak aktif.' },
        { status: 400 }
      );
    }

    const variants = (prod.variants as Array<{
      id: string;
      name: string;
      price_adjustment: number;
      is_available: boolean;
    }>) ?? [];
    const variant = reqItem.variantId
      ? variants.find((v) => v.id === reqItem.variantId)
      : variants[0] ?? null;

    if (reqItem.variantId && (!variant || !variant.is_available)) {
      return NextResponse.json(
        { error: `Varian untuk ${prod.name} tidak tersedia.` },
        { status: 400 }
      );
    }

    const basePrice =
      Number(prod.discount_price) > 0 ? Number(prod.discount_price) : Number(prod.price);
    if (basePrice <= 0) {
      return NextResponse.json(
        {
          error: `Harga untuk ${prod.name} belum dikonfigurasi oleh admin (masih Rp 0).`,
        },
        { status: 400 }
      );
    }

    const unitPrice = Math.max(0, basePrice + Number(variant?.price_adjustment ?? 0));
    const invList = (prod.inventory as Array<{
      id: string;
      variant_id: string | null;
      stock_quantity: number;
      reserved_quantity: number;
    }>) ?? [];

    const inv =
      invList.find((r) => r.variant_id === (variant?.id ?? null)) ?? invList[0] ?? null;

    const available = inv
      ? Math.max(0, inv.stock_quantity - inv.reserved_quantity)
      : 0;
    if (available < reqItem.quantity) {
      return NextResponse.json(
        {
          error: `Stok ${prod.name} (${variant?.name ?? 'Regular'}) tidak mencukupi. Tersisa ${available}.`,
        },
        { status: 400 }
      );
    }

    const lineSubtotal = unitPrice * reqItem.quantity;
    subtotal += lineSubtotal;

    preparedItems.push({
      product_id: prod.id,
      variant_id: variant?.id ?? null,
      product_name: prod.name,
      variant_name: variant?.name ?? 'Regular',
      unit_price: unitPrice,
      quantity: reqItem.quantity,
      subtotal: lineSubtotal,
      inventory_id: inv?.id ?? null,
      prev_reserved: inv?.reserved_quantity ?? 0,
      stock_quantity: inv?.stock_quantity ?? 0,
    });
  }

  // Validate optional discount code server-side
  let discountAmount = 0;
  let appliedDiscountCode = '';
  if (input.discountCode && input.discountCode.trim().length > 0) {
    const codeUpper = input.discountCode.trim().toUpperCase();
    const { data: dc } = await admin
      .from('discount_codes')
      .select('*')
      .eq('code', codeUpper)
      .eq('is_active', true)
      .maybeSingle();

    const now = Date.now();
    const validWindow =
      dc &&
      (!dc.starts_at || new Date(dc.starts_at).getTime() <= now) &&
      (!dc.ends_at || new Date(dc.ends_at).getTime() >= now) &&
      (!dc.max_uses || dc.used_count < dc.max_uses) &&
      subtotal >= Number(dc.min_order_amount ?? 0);

    if (!validWindow || !dc) {
      return NextResponse.json(
        { error: 'Kode diskon tidak valid, kadaluarsa, atau belum memenuhi minimum order.' },
        { status: 400 }
      );
    }

    discountAmount =
      dc.discount_type === 'percentage'
        ? Math.round((subtotal * Number(dc.discount_value)) / 100)
        : Math.min(subtotal, Number(dc.discount_value));
    appliedDiscountCode = codeUpper;

    await admin
      .from('discount_codes')
      .update({ used_count: dc.used_count + 1 })
      .eq('id', dc.id);
  }

  const deliveryFee = input.fulfillmentType === 'delivery' ? 5000 : 0;
  const grandTotal = Math.max(0, subtotal - discountAmount + deliveryFee);

  // Upsert Customer CRM record
  let customerId: string | null = null;
  if (user) {
    const { data: cust } = await admin
      .from('customers')
      .upsert(
        {
          user_id: user.id,
          full_name: input.customerName,
          whatsapp_number: input.whatsappNumber,
          email: input.email || user.email || '',
        },
        { onConflict: 'user_id' }
      )
      .select('id')
      .single();
    customerId = cust?.id ?? null;
  } else {
    const { data: cust } = await admin
      .from('customers')
      .insert({
        full_name: input.customerName,
        whatsapp_number: input.whatsappNumber,
        email: input.email || '',
      })
      .select('id')
      .single();
    customerId = cust?.id ?? null;
  }

  const expMinutes = Number(qrisConfig.expiration_minutes ?? 1440);
  const expiresAt = new Date(Date.now() + expMinutes * 60_000).toISOString();

  // Create Order
  const { data: order, error: orderErr } = await admin
    .from('orders')
    .insert({
      user_id: user?.id ?? null,
      customer_id: customerId,
      customer_name: input.customerName,
      whatsapp_number: input.whatsappNumber,
      email: input.email || '',
      fulfillment_type: input.fulfillmentType,
      delivery_address: input.deliveryAddress || '',
      order_notes: input.orderNotes || '',
      subtotal,
      delivery_fee: deliveryFee,
      discount_amount: discountAmount,
      discount_code: appliedDiscountCode,
      grand_total: grandTotal,
      payment_status: 'awaiting_payment',
      order_status: 'awaiting_payment',
      expires_at: expiresAt,
    })
    .select('*')
    .single();

  if (orderErr || !order) {
    return NextResponse.json(
      { error: orderErr?.message || 'Gagal membuat pesanan' },
      { status: 500 }
    );
  }

  // Insert Order Items & Reserve Inventory
  await admin.from('order_items').insert(
    preparedItems.map((i) => ({
      order_id: order.id,
      product_id: i.product_id,
      variant_id: i.variant_id,
      product_name: i.product_name,
      variant_name: i.variant_name,
      unit_price: i.unit_price,
      quantity: i.quantity,
      subtotal: i.subtotal,
    }))
  );

  for (const item of preparedItems) {
    if (item.inventory_id) {
      await admin
        .from('inventory')
        .update({ reserved_quantity: item.prev_reserved + item.quantity })
        .eq('id', item.inventory_id);

      await admin.from('inventory_movements').insert({
        inventory_id: item.inventory_id,
        product_id: item.product_id,
        variant_id: item.variant_id,
        movement_type: 'reserve',
        quantity_delta: -item.quantity,
        previous_quantity: item.stock_quantity - item.prev_reserved,
        new_quantity: item.stock_quantity - item.prev_reserved - item.quantity,
        reason: `Reserved for Order ${order.order_number}`,
        actor_id: user?.id ?? null,
      });
    }
  }

  // Create Payment record
  const paymentNumber = `PAY-${order.order_number}`;
  await admin.from('payments').insert({
    order_id: order.id,
    payment_number: paymentNumber,
    amount: grandTotal,
    payment_method: 'qris',
    payment_status: 'awaiting_payment',
    verification_status: 'pending',
  });

  // Order Status History
  await admin.from('order_status_history').insert({
    order_id: order.id,
    from_status: null,
    to_status: 'awaiting_payment',
    note: 'Pesanan berhasil dibuat. Menunggu pembayaran QRIS.',
    actor_id: user?.id ?? null,
    actor_role: user ? 'customer' : 'guest',
  });

  // Clear authenticated user's DB cart
  if (user) {
    const { data: cart } = await admin
      .from('carts')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();
    if (cart) {
      await admin.from('cart_items').delete().eq('cart_id', cart.id);
    }
  }

  await Promise.all([
    createAdminNotification({
      type: 'new_order',
      title: `Pesanan Baru ${order.order_number}`,
      message: `${input.customerName} membuat pesanan senilai Rp ${grandTotal.toLocaleString('id-ID')}.`,
      relatedEntity: 'orders',
      relatedId: order.id,
    }),
    createCustomerNotification({
      userId: user?.id,
      type: 'order_created',
      title: `Pesanan ${order.order_number} Dibuat`,
      message: 'Silakan lakukan pembayaran QRIS dan unggah bukti transfer.',
      linkUrl: `/orders/${order.order_number}/pay`,
    }),
  ]);

  return NextResponse.json({
    orderNumber: order.order_number,
    orderId: order.id,
    grandTotal,
  });
}
