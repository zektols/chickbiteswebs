import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { AdminOrderDetailClient } from '@/components/admin/AdminOrderDetailClient';

export const dynamic = 'force-dynamic';

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const adminUser = await getAuthenticatedAdmin('orders');
  if (!adminUser) redirect('/admin');

  const { id } = await params;
  const admin = createAdminSupabaseClient();
  if (!admin) notFound();

  const { data: order } = await admin
    .from('orders')
    .select(
      `
      *,
      items:order_items(*),
      proofs:payment_proofs(storage_path, is_latest, created_at),
      history:order_status_history(*)
    `
    )
    .eq('id', id)
    .maybeSingle();

  if (!order) notFound();

  const proofs = (order.proofs as Array<{ storage_path: string; is_latest: boolean }>) ?? [];
  const latestProof = proofs.find((p) => p.is_latest) ?? proofs[0];
  let signedProofUrl: string | null = null;

  if (latestProof?.storage_path) {
    const { data } = await admin.storage
      .from('payment-proofs')
      .createSignedUrl(latestProof.storage_path, 300);
    signedProofUrl = data?.signedUrl ?? null;
  }

  return (
    <AdminOrderDetailClient
      order={{
        ...order,
        items: (order.items as never[]) ?? [],
        history: ((order.history as Array<{ created_at: string }>) ?? []).sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        ) as never[],
      }}
      signedProofUrl={signedProofUrl}
    />
  );
}
