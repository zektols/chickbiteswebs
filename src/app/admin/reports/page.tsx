import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ReportsCenter } from '@/components/admin/ReportsCenter';

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  const adminUser = await getAuthenticatedAdmin('reports');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const [ordRes, payRes, invRes, custRes, srvRes] = admin
    ? await Promise.all([
        admin
          .from('orders')
          .select('order_number, customer_name, grand_total, payment_status, order_status, created_at, items:order_items(product_name, quantity, subtotal)')
          .order('created_at', { ascending: false }),
        admin
          .from('payments')
          .select('payment_number, amount, payment_status, verification_status, created_at')
          .order('created_at', { ascending: false }),
        admin.from('inventory').select('stock_quantity, reserved_quantity, product:products(name)'),
        admin
          .from('customers')
          .select('full_name, whatsapp_number, email, created_at')
          .order('created_at', { ascending: false }),
        admin
          .from('survey_responses')
          .select('full_name, preferred_product, favorite_cilin_flavor, created_at')
          .order('created_at', { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const inventory = (invRes.data ?? []).map((i) => ({
    ...i,
    product: Array.isArray(i.product) ? i.product[0] ?? null : i.product,
  }));

  return (
    <ReportsCenter
      orders={ordRes.data ?? []}
      payments={payRes.data ?? []}
      inventory={inventory}
      customers={custRes.data ?? []}
      surveys={srvRes.data ?? []}
    />
  );
}
