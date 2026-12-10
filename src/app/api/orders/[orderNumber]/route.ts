import { rateLimit } from '@/lib/security/rate-limit';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import {
  createAdminNotification,
  createCustomerNotification,
} from '@/lib/auth/audit';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await params;
  const admin = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();
  if (!admin || !supabase) {
    return NextResponse.json({ error: 'Database belum dikonfigurasi' }, { status: 503 });
  }

  const { data: order } = await admin
    .from('orders')
    .select(
      `
      *,
      items:order_items(*),
      payment:payments(*),
      proofs:payment_proofs(id, file_name, mime_type, file_size, is_latest, created_at),
      history:order_status_history(*)
    `
    )
    .eq('order_number', orderNumber)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  const limited = rateLimit(request, 'orders:cancel', 10, 600000);
  if (limited) return limited;

  const { orderNumber } = await params;
  const admin = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();
  if (!admin || !supabase) {
    return NextResponse.json({ error: 'Database belum dikonfigurasi' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Login diperlukan untuk membatalkan pesanan' }, { status: 401 });
  }

  const body = await request.json();
  if (body?.action !== 'cancel') {
    return NextResponse.json({ error: 'Aksi tidak diizinkan' }, { status: 400 });
  }

  const { data: order } = await admin
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('order_number', orderNumber)
    .maybeSingle();

  if (!order || order.user_id !== user.id) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
  }

  const { data: rulesRow } = await admin
    .from('website_settings')
    .select('value')
    .eq('setting_key', 'cancellation_rules')
    .maybeSingle();

  const allowedStatuses: string[] = (
    rulesRow?.value as { allow_customer_cancel_statuses?: string[] }
  )?.allow_customer_cancel_statuses ?? ['awaiting_payment', 'payment_rejected'];

  if (!allowedStatuses.includes(order.order_status)) {
    return NextResponse.json(
      {
        error: `Pesanan dengan status "${order.order_status}" tidak dapat dibatalkan langsung oleh pelanggan.`,
      },
      { status: 400 }
    );
  }

  const reason = String(body?.reason || 'Dibatalkan oleh pelanggan').slice(0, 300);

  await admin
    .from('orders')
    .update({
      order_status: 'cancelled',
      cancellation_reason: reason,
    })
    .eq('id', order.id);

  // Release reserved inventory
  const items = (order.items as Array<{
    product_id: string | null;
    variant_id: string | null;
    quantity: number;
  }>) ?? [];

  for (const item of items) {
    if (!item.product_id) continue;
    const { data: inv } = await admin
      .from('inventory')
      .select('*')
      .eq('product_id', item.product_id)
      .maybeSingle();
    if (inv) {
      const nextReserved = Math.max(0, inv.reserved_quantity - item.quantity);
      await admin
        .from('inventory')
        .update({ reserved_quantity: nextReserved })
        .eq('id', inv.id);
    }
  }

  await admin.from('order_status_history').insert({
    order_id: order.id,
    from_status: order.order_status,
    to_status: 'cancelled',
    note: reason,
    actor_id: user.id,
    actor_role: 'customer',
  });

  await Promise.all([
    createAdminNotification({
      type: 'order_cancelled',
      title: `Pesanan ${order.order_number} Dibatalkan`,
      message: reason,
      relatedEntity: 'orders',
      relatedId: order.id,
    }),
    createCustomerNotification({
      userId: user.id,
      type: 'order_cancelled',
      title: `Pesanan ${order.order_number} Dibatalkan`,
      message: reason,
      linkUrl: `/account/orders/${order.order_number}`,
    }),
  ]);

  return NextResponse.json({ ok: true });
}
