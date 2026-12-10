import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { slugify } from '@/lib/utils/format';

export async function GET() {
  const adminUser = await getAuthenticatedAdmin('products');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ categories: [] });
  const { data } = await admin
    .from('product_categories')
    .select('*')
    .order('sort_order', { ascending: true });
  return NextResponse.json({ categories: data ?? [] });
}

export async function POST(request: Request) {
  const adminUser = await getAuthenticatedAdmin('products');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const body = await request.json();
  const name = String(body?.name || '').trim();
  if (!name) return NextResponse.json({ error: 'Nama kategori wajib' }, { status: 400 });

  const { data, error } = await admin
    .from('product_categories')
    .insert({
      name,
      slug: slugify(body.slug || name),
      description: body.description || '',
      sort_order: Number(body.sort_order || 0),
      is_active: true,
    })
    .select('*')
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ category: data });
}

export async function PATCH(request: Request) {
  const adminUser = await getAuthenticatedAdmin('products');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const body = await request.json();
  if (!body?.id) return NextResponse.json({ error: 'id wajib' }, { status: 400 });

  const { error } = await admin
    .from('product_categories')
    .update({
      name: body.name,
      description: body.description,
      sort_order: body.sort_order,
      is_active: body.is_active,
    })
    .eq('id', body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const adminUser = await getAuthenticatedAdmin('products');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id wajib' }, { status: 400 });
  await admin.from('product_categories').delete().eq('id', id);
  return NextResponse.json({ ok: true });
}
