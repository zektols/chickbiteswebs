import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { recordActivityLog } from '@/lib/auth/audit';

/**
 * Product gallery management: upload (image/video), reorder, featured,
 * alt text and delete. Files live in the public "public-media" bucket under
 * products/<productId>/ and are also registered in media_library.
 */

const ALLOWED = new Map([
  ['image/jpeg', 'image'],
  ['image/png', 'image'],
  ['image/webp', 'image'],
  ['video/mp4', 'video'],
]);
const MAX_IMAGE = 8 * 1024 * 1024;
const MAX_VIDEO = 25 * 1024 * 1024;

async function guard() {
  const adminUser = await getAuthenticatedAdmin('products');
  if (!adminUser) return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  const admin = createAdminSupabaseClient();
  if (!admin) return { error: NextResponse.json({ error: 'DB unavailable' }, { status: 503 }) };
  return { adminUser, admin };
}

export async function POST(request: Request) {
  const g = await guard();
  if ('error' in g) return g.error;
  const { adminUser, admin } = g;

  const form = await request.formData();
  const file = form.get('file');
  const productId = String(form.get('productId') || '');
  const altText = String(form.get('altText') || '').slice(0, 200);

  if (!productId) return NextResponse.json({ error: 'productId wajib' }, { status: 400 });
  if (!(file instanceof File)) return NextResponse.json({ error: 'File wajib dipilih' }, { status: 400 });

  const kind = ALLOWED.get(file.type);
  if (!kind) {
    return NextResponse.json({ error: 'Format harus JPG, PNG, WEBP, atau MP4.' }, { status: 400 });
  }
  if (file.size > (kind === 'video' ? MAX_VIDEO : MAX_IMAGE)) {
    return NextResponse.json(
      { error: kind === 'video' ? 'Video maksimal 25MB.' : 'Gambar maksimal 8MB.' },
      { status: 400 }
    );
  }

  const { data: product } = await admin
    .from('products')
    .select('id, name')
    .eq('id', productId)
    .maybeSingle();
  if (!product) return NextResponse.json({ error: 'Produk tidak ditemukan' }, { status: 404 });

  const ext = file.type === 'video/mp4' ? 'mp4' : file.type.split('/')[1].replace('jpeg', 'jpg');
  const storagePath = `products/${productId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

  const { error: upErr } = await admin.storage
    .from('public-media')
    .upload(storagePath, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      upsert: false,
    });
  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

  const { data: pub } = admin.storage.from('public-media').getPublicUrl(storagePath);

  const { data: existing } = await admin
    .from('product_media')
    .select('id, sort_order, is_featured')
    .eq('product_id', productId);
  const list = existing ?? [];
  const nextOrder = list.reduce((m, r) => Math.max(m, r.sort_order), -1) + 1;
  const hasFeatured = list.some((r) => r.is_featured);

  const { data: media, error } = await admin
    .from('product_media')
    .insert({
      product_id: productId,
      media_url: pub.publicUrl,
      storage_path: storagePath,
      media_type: kind,
      alt_text: altText || product.name,
      is_featured: !hasFeatured && kind === 'image',
      sort_order: nextOrder,
    })
    .select('*')
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await admin.from('media_library').insert({
    file_name: file.name,
    storage_path: storagePath,
    public_url: pub.publicUrl,
    file_type: kind,
    mime_type: file.type,
    file_size: file.size,
    folder: 'products',
    alt_text: altText || product.name,
    uploaded_by: adminUser.userId,
  });

  await recordActivityLog({
    actorId: adminUser.userId,
    actorEmail: adminUser.email,
    actorRole: adminUser.primaryRole,
    action: 'upload_product_media',
    entityType: 'products',
    entityId: productId,
    details: { file: file.name, type: kind },
  });

  return NextResponse.json({ media });
}

export async function PATCH(request: Request) {
  const g = await guard();
  if ('error' in g) return g.error;
  const { adminUser, admin } = g;

  const body = (await request.json()) as {
    productId: string;
    order?: string[];
    featuredId?: string;
    mediaId?: string;
    altText?: string;
  };
  if (!body.productId) return NextResponse.json({ error: 'productId wajib' }, { status: 400 });

  if (Array.isArray(body.order)) {
    await Promise.all(
      body.order.map((id, idx) =>
        admin.from('product_media').update({ sort_order: idx }).eq('id', id).eq('product_id', body.productId)
      )
    );
  }

  if (body.featuredId) {
    await admin.from('product_media').update({ is_featured: false }).eq('product_id', body.productId);
    await admin
      .from('product_media')
      .update({ is_featured: true })
      .eq('id', body.featuredId)
      .eq('product_id', body.productId);
  }

  if (body.mediaId && typeof body.altText === 'string') {
    await admin
      .from('product_media')
      .update({ alt_text: body.altText.slice(0, 200) })
      .eq('id', body.mediaId)
      .eq('product_id', body.productId);
  }

  await recordActivityLog({
    actorId: adminUser.userId,
    actorEmail: adminUser.email,
    actorRole: adminUser.primaryRole,
    action: 'update_product_media',
    entityType: 'products',
    entityId: body.productId,
    details: { reordered: !!body.order, featuredId: body.featuredId ?? null },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const g = await guard();
  if ('error' in g) return g.error;
  const { adminUser, admin } = g;

  const id = new URL(request.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id wajib' }, { status: 400 });

  const { data: media } = await admin.from('product_media').select('*').eq('id', id).maybeSingle();
  if (!media) return NextResponse.json({ error: 'Media tidak ditemukan' }, { status: 404 });

  await admin.from('product_media').delete().eq('id', id);

  // Remove the stored file only if no other record still references it.
  if (media.storage_path) {
    const { count } = await admin
      .from('product_media')
      .select('id', { count: 'exact', head: true })
      .eq('storage_path', media.storage_path);
    if (!count) {
      await admin.storage.from('public-media').remove([media.storage_path]);
      await admin.from('media_library').delete().eq('storage_path', media.storage_path);
    }
  }

  if (media.is_featured) {
    const { data: next } = await admin
      .from('product_media')
      .select('id')
      .eq('product_id', media.product_id)
      .eq('media_type', 'image')
      .order('sort_order')
      .limit(1);
    if (next?.[0]) await admin.from('product_media').update({ is_featured: true }).eq('id', next[0].id);
  }

  await recordActivityLog({
    actorId: adminUser.userId,
    actorEmail: adminUser.email,
    actorRole: adminUser.primaryRole,
    action: 'delete_product_media',
    entityType: 'products',
    entityId: media.product_id,
    details: { mediaId: id },
  });

  return NextResponse.json({ ok: true });
}
