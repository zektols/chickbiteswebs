import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ProductsManager } from '@/components/admin/ProductsManager';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const adminUser = await getAuthenticatedAdmin('products');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const [prodRes, catRes] = admin
    ? await Promise.all([
        admin
          .from('products')
          .select('*, category:product_categories(name), media:product_media(id, media_url, media_type, alt_text, is_featured, sort_order)')
          .order('created_at', { ascending: false }),
        admin.from('product_categories').select('id, name').order('sort_order', { ascending: true }),
      ])
    : [{ data: [] }, { data: [] }];

  const products = (prodRes.data ?? []).map((p) => ({
    ...p,
    category: Array.isArray(p.category) ? p.category[0] ?? null : p.category,
  }));

  return <ProductsManager initialProducts={products} categories={catRes.data ?? []} />;
}
