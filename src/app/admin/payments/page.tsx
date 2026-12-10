import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { PaymentsVerifier } from '@/components/admin/PaymentsVerifier';

export const dynamic = 'force-dynamic';

export default async function AdminPaymentsPage() {
  const adminUser = await getAuthenticatedAdmin('payments');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const { data } = admin
    ? await admin
        .from('payments')
        .select(
          `
          *,
          order:orders(id, order_number, customer_name, whatsapp_number, order_status),
          proofs:payment_proofs(id, storage_path, file_name, mime_type, is_latest, created_at)
        `
        )
        .order('created_at', { ascending: false })
    : { data: [] };

  const normalized = (data ?? []).map((row) => ({
    ...row,
    order: Array.isArray(row.order) ? row.order[0] ?? null : row.order,
    proofs: (row.proofs as never[]) ?? [],
  }));

  return <PaymentsVerifier initialPayments={normalized} />;
}
