import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { CustomersManager } from '@/components/admin/CustomersManager';

export const dynamic = 'force-dynamic';

export default async function AdminCustomersPage() {
  const adminUser = await getAuthenticatedAdmin('customers');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const [custRes, ordRes] = admin
    ? await Promise.all([
        admin.from('customers').select('*').order('created_at', { ascending: false }),
        admin.from('orders').select('customer_id, grand_total, payment_status'),
      ])
    : [{ data: [] }, { data: [] }];

  const statsMap = new Map<string, { count: number; spending: number }>();
  for (const o of ordRes.data ?? []) {
    if (!o.customer_id) continue;
    const prev = statsMap.get(o.customer_id) ?? { count: 0, spending: 0 };
    statsMap.set(o.customer_id, {
      count: prev.count + 1,
      spending:
        prev.spending + (o.payment_status === 'paid' ? Number(o.grand_total) : 0),
    });
  }

  const enriched = (custRes.data ?? []).map((c) => {
    const st = statsMap.get(c.id) ?? { count: 0, spending: 0 };
    return { ...c, totalOrders: st.count, totalSpending: st.spending };
  });

  return <CustomersManager initialCustomers={enriched} />;
}
