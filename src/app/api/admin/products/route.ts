import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { recordActivityLog } from '@/lib/auth/audit';
import { slugify } from '@/lib/utils/format';

export async function GET() {
  const adminUser = await getAuthenticatedAdmin('products');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ products: [], categories: [] });

  const [{ data: products }, { data: categories }] = await Promise.all([
    admin
      .from('products')
      .select(
        `
        *,
        category:product_categories(*),
        variants:product_variants(*),
        media:product_media(*),
        inventory(*)
      `
      )
      .order('created_at', { ascending: false }),
    admin.from('product_categories').select('*').order('sort_order', { ascending: true }),
  ]);

  return NextResponse.json({ products: products ?? [], categories: categories ?? [] });
}

export async function POST(request: Request) {
  const adminUser = await getAuthenticatedAdmin('products');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const body = await request.json();

  // Duplicate product action
  if (body?.action === 'duplicate' && body?.sourceId) {
    const { data: src } = await admin
      .from('products')
      .select('*, variants:product_variants(*), inventory(*)')
      .eq('id', body.sourceId)
      .single();
    if (!src) return NextResponse.json({ error: 'Produk asal tidak ditemukan' }, { status: 404 });

    const suffix = Math.random().toString(36).slice(2, 6);
    const { data: dup, error } = await admin
      .from('products')
      .insert({
        category_id: src.category_id,
        name: `${src.name} (Copy)`,
        slug: `${src.slug}-copy-${suffix}`,
        short_description: src.short_description,
        description: src.description,
        price: src.price,
        discount_price: src.discount_price,
        sku: src.sku ? `${src.sku}-${suffix.toUpperCase()}` : null,
        status: 'draft',
        is_available: src.is_available,
        is_featured: false,
        seo_title: src.seo_title,
        seo_description: src.seo_description,
      })
      .select('*')
      .single();

    if (error || !dup) return NextResponse.json({ error: error?.message }, { status: 500 });

    const { data: v } = await admin
      .from('product_variants')
      .insert({
        product_id: dup.id,
        name: 'Regular Pack',
        variant_type: 'Ukuran',
        price_adjustment: 0,
        is_available: true,
        sort_order: 1,
      })
      .select('id')
      .single();

    await admin.from('inventory').insert({
      product_id: dup.id,
      variant_id: v?.id ?? null,
      stock_quantity: 0,
      low_stock_threshold: 10,
    });

    await recordActivityLog({
      actorId: adminUser.userId,
      actorEmail: adminUser.email,
      actorRole: adminUser.primaryRole,
      action: 'duplicate_product',
      entityType: 'products',
      entityId: dup.id,
    });

    return NextResponse.json({ product: dup });
  }

  const name = String(body?.name || '').trim();
  if (!name) return NextResponse.json({ error: 'Nama produk wajib diisi' }, { status: 400 });

  const slug = slugify(body.slug || name) || `prod-${Date.now()}`;
  const { data: created, error } = await admin
    .from('products')
    .insert({
      category_id: body.category_id || null,
      name,
      slug,
      short_description: body.short_description || '',
      description: body.description || '',
      price: Number(body.price || 0),
      discount_price: body.discount_price ? Number(body.discount_price) : null,
      sku: body.sku || null,
      status: body.status || 'published',
      is_available: body.is_available ?? true,
      is_featured: Boolean(body.is_featured),
      seo_title: body.seo_title || `${name} — ChickBites`,
      seo_description: body.seo_description || body.short_description || '',
    })
    .select('*')
    .single();

  if (error || !created) {
    return NextResponse.json({ error: error?.message || 'Gagal membuat produk' }, { status: 500 });
  }

  const { data: defaultVar } = await admin
    .from('product_variants')
    .insert({
      product_id: created.id,
      name: body.variant_name || 'Regular Pack',
      variant_type: 'Ukuran',
      price_adjustment: 0,
      is_available: true,
      sort_order: 1,
    })
    .select('id')
    .single();

  await admin.from('inventory').insert({
    product_id: created.id,
    variant_id: defaultVar?.id ?? null,
    stock_quantity: Number(body.stock_quantity || 0),
    low_stock_threshold: Number(body.low_stock_threshold || 10),
  });

  if (body.image_url) {
    await admin.from('product_media').insert({
      product_id: created.id,
      media_url: body.image_url,
      media_type: 'image',
      alt_text: name,
      is_featured: true,
      sort_order: 1,
    });
  }

  await recordActivityLog({
    actorId: adminUser.userId,
    actorEmail: adminUser.email,
    actorRole: adminUser.primaryRole,
    action: 'create_product',
    entityType: 'products',
    entityId: created.id,
    details: { name, price: created.price },
  });

  return NextResponse.json({ product: created });
}

export async function PATCH(request: Request) {
  const adminUser = await getAuthenticatedAdmin('products');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const body = await request.json();
  const { id, ...fields } = body;
  if (!id) return NextResponse.json({ error: 'id wajib diisi' }, { status: 400 });

  // Attach media if requested
  if (fields.add_media_url) {
    await admin.from('product_media').insert({
      product_id: id,
      media_url: fields.add_media_url,
      media_type: fields.add_media_type || 'image',
      alt_text: fields.add_media_alt || '',
      is_featured: Boolean(fields.add_media_featured),
      sort_order: 1,
    });
    return NextResponse.json({ ok: true });
  }

  if (fields.remove_media_id) {
    await admin.from('product_media').delete().eq('id', fields.remove_media_id);
    return NextResponse.json({ ok: true });
  }

  const allowed: Record<string, unknown> = {};
  for (const key of [
    'name',
    'slug',
    'category_id',
    'short_description',
    'description',
    'price',
    'discount_price',
    'sku',
    'status',
    'is_available',
    'is_featured',
    'seo_title',
    'seo_description',
  ]) {
    if (key in fields) allowed[key] = fields[key];
  }

  const { error } = await admin.from('products').update(allowed).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await recordActivityLog({
    actorId: adminUser.userId,
    actorEmail: adminUser.email,
    actorRole: adminUser.primaryRole,
    action: 'update_product',
    entityType: 'products',
    entityId: id,
    details: allowed,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const adminUser = await getAuthenticatedAdmin('products');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id wajib diisi' }, { status: 400 });

  const { error } = await admin.from('products').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await recordActivityLog({
    actorId: adminUser.userId,
    actorEmail: adminUser.email,
    actorRole: adminUser.primaryRole,
    action: 'delete_product',
    entityType: 'products',
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
