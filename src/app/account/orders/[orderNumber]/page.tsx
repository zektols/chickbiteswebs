import React from 'react';
import { notFound } from 'next/navigation';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getCatalogData, getStorefrontSettings } from '@/lib/data/storefront';
import { StorefrontShell } from '@/components/layout/StorefrontShell';
import { OrderTrackingTimeline } from '@/components/commerce/OrderTrackingTimeline';

export const dynamic = 'force-dynamic';

export default async function OrderTrackingPage({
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
  if (!admin) notFound();

  const [{ data: order }, { data: rulesRow }] = await Promise.all([
    admin
      .from('orders')
      .select(
        `
        *,
        items:order_items(*),
        payment:payments(rejection_reason),
        history:order_status_history(*)
      `
      )
      .eq('order_number', orderNumber)
      .maybeSingle(),
    admin
      .from('website_settings')
      .select('value')
      .eq('setting_key', 'cancellation_rules')
      .maybeSingle(),
  ]);

  if (!order) notFound();

  const allowCancelStatuses = (
    rulesRow?.value as { allow_customer_cancel_statuses?: string[] }
  )?.allow_customer_cancel_statuses ?? ['awaiting_payment', 'payment_rejected'];

  const normalized = {
    ...order,
    items: (order.items as never[]) ?? [],
    history: ((order.history as Array<{ created_at: string }>) ?? []).sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    ) as never[],
    payment: Array.isArray(order.payment) ? order.payment[0] ?? null : order.payment,
  };

  return (
    <StorefrontShell
      announcement={settings.announcement}
      contact={settings.contact}
      products={catalog.products}
    >
      <OrderTrackingTimeline
        order={normalized}
        allowCancelStatuses={allowCancelStatuses}
        whatsappUrl={settings.contact.whatsapp_url}
      />
    </StorefrontShell>
  );
}
