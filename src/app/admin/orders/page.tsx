import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { OrdersManager } from '@/components/admin/OrdersManager';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const adminUser = await getAuthenticatedAdmin('orders');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const { data } = admin
    ? await admin
        .from('orders')
        .select('*, items:order_items(product_name, variant_name, quantity)')
        .order('created_at', { ascending: false })
    : { data: [] };

  return <OrdersManager initialOrders={data ?? []} />;
}
