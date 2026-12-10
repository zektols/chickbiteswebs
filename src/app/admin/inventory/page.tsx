import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { InventoryManager } from '@/components/admin/InventoryManager';

export const dynamic = 'force-dynamic';

export default async function AdminInventoryPage() {
  const adminUser = await getAuthenticatedAdmin('inventory');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const [invRes, movRes] = admin
    ? await Promise.all([
        admin
          .from('inventory')
          .select('*, product:products(id, name, sku), variant:product_variants(id, name)')
          .order('updated_at', { ascending: false }),
        admin
          .from('inventory_movements')
          .select('*, product:products(name)')
          .order('created_at', { ascending: false })
          .limit(50),
      ])
    : [{ data: [] }, { data: [] }];

  const inventory = (invRes.data ?? []).map((r) => ({
    ...r,
    product: Array.isArray(r.product) ? r.product[0] ?? null : r.product,
    variant: Array.isArray(r.variant) ? r.variant[0] ?? null : r.variant,
  }));

  const movements = (movRes.data ?? []).map((m) => ({
    ...m,
    product: Array.isArray(m.product) ? m.product[0] ?? null : m.product,
  }));

  return <InventoryManager inventory={inventory} movements={movements} />;
}
