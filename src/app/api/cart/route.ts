import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ items: [] });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ items: [] });
  }

  const { data: cart } = await supabase
    .from('carts')
    .select(
      `
      id,
      cart_items(
        id,
        product_id,
        variant_id,
        quantity,
        product:products(id, name, slug, price, discount_price, media:product_media(media_url, is_featured, media_type)),
        variant:product_variants(id, name, price_adjustment)
      )
    `
    )
    .eq('user_id', user.id)
    .maybeSingle();

  const rawItems = (cart?.cart_items as Array<Record<string, unknown>>) ?? [];
  const items = rawItems
    .filter((row) => row.product)
    .map((row) => {
      const p = row.product as Record<string, unknown>;
      const v = row.variant as Record<string, unknown> | null;
      const media = (p.media as Array<Record<string, unknown>>) ?? [];
      const featuredImg =
        (media.find((m) => m.is_featured && m.media_type === 'image')?.media_url as string) ||
        (media.find((m) => m.media_type === 'image')?.media_url as string) ||
        null;

      const base =
        Number(p.discount_price) > 0 ? Number(p.discount_price) : Number(p.price ?? 0);
      const unitPrice = base > 0 ? Math.max(0, base + Number(v?.price_adjustment ?? 0)) : 0;

      return {
        key: `${row.product_id}::${row.variant_id ?? 'default'}`,
        productId: String(row.product_id),
        variantId: (row.variant_id as string | null) ?? null,
        productName: String(p.name),
        productSlug: String(p.slug),
        variantName: String(v?.name ?? 'Regular'),
        unitPrice,
        quantity: Number(row.quantity ?? 1),
        imageUrl: featuredImg,
        maxStock: 99,
      };
    });

  return NextResponse.json({ items });
}

export async function PUT(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: true });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const items = Array.isArray(body?.items) ? body.items : [];

  let { data: cart } = await supabase
    .from('carts')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!cart) {
    const { data: created } = await supabase
      .from('carts')
      .insert({ user_id: user.id })
      .select('id')
      .single();
    cart = created;
  }

  if (!cart) {
    return NextResponse.json({ error: 'Unable to initialize cart' }, { status: 500 });
  }

  await supabase.from('cart_items').delete().eq('cart_id', cart.id);

  if (items.length > 0) {
    const rows = items.map(
      (i: { productId: string; variantId?: string | null; quantity: number }) => ({
        cart_id: cart.id,
        product_id: i.productId,
        variant_id: i.variantId ?? null,
        quantity: Math.max(1, Number(i.quantity || 1)),
      })
    );
    await supabase.from('cart_items').insert(rows);
  }

  return NextResponse.json({ ok: true });
}
