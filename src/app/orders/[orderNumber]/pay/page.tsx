import React from 'react';
import { notFound } from 'next/navigation';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getCatalogData, getStorefrontSettings } from '@/lib/data/storefront';
import { StorefrontShell } from '@/components/layout/StorefrontShell';
import { QrisPaymentView } from '@/components/commerce/QrisPaymentView';

export const dynamic = 'force-dynamic';

export default async function OrderPaymentPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const [settings, catalog] = await Promise.all([
    getStorefrontSettings(),
    getCatalogData(),
  ]);

  const admin = createAdminSupabaseClient();
  if (!admin) {
    notFound();
  }

  const { data: order } = await admin
    .from('orders')
    .select(
      `
      id, order_number, customer_name, grand_total, payment_status, order_status, expires_at,
      payment:payments(id, payment_number, verification_status, rejection_reason),
      proofs:payment_proofs(id, file_name, mime_type, created_at, is_latest)
    `
    )
    .eq('order_number', orderNumber)
    .maybeSingle();

  if (!order) {
    notFound();
  }

  const normalizedOrder = {
    ...order,
    payment: Array.isArray(order.payment) ? order.payment[0] ?? null : order.payment,
  };

  return (
    <StorefrontShell
      announcement={settings.announcement}
      contact={settings.contact}
      products={catalog.products}
    >
      <QrisPaymentView order={normalizedOrder} qris={settings.qris} />
    </StorefrontShell>
  );
}
