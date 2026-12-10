import React from 'react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getCatalogData, getStorefrontSettings } from '@/lib/data/storefront';
import { StorefrontShell } from '@/components/layout/StorefrontShell';
import { CustomerAccountView } from '@/components/commerce/CustomerAccountView';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const [settings, catalog, supabase] = await Promise.all([
    getStorefrontSettings(),
    getCatalogData(),
    createServerSupabaseClient(),
  ]);

  let userData: { id: string; email: string } | null = null;
  let profile = null;
  let addresses: Array<{
    id: string;
    label: string;
    recipient_name: string;
    whatsapp_number: string;
    address_line: string;
    is_default: boolean;
  }> = [];
  let orders: Array<{
    id: string;
    order_number: string;
    grand_total: number;
    payment_status: string;
    order_status: string;
    created_at: string;
  }> = [];
  let notifications: Array<{
    id: string;
    title: string;
    message: string;
    link_url: string;
    is_read: boolean;
    created_at: string;
  }> = [];

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      userData = { id: user.id, email: user.email || '' };
      const [pRes, aRes, oRes, nRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name, whatsapp_number')
          .eq('id', user.id)
          .maybeSingle(),
        supabase.from('addresses').select('*').eq('user_id', user.id),
        supabase
          .from('orders')
          .select('id, order_number, grand_total, payment_status, order_status, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(15),
      ]);

      profile = pRes.data;
      addresses = aRes.data ?? [];
      orders = oRes.data ?? [];
      notifications = nRes.data ?? [];
    }
  }

  return (
    <StorefrontShell
      announcement={settings.announcement}
      contact={settings.contact}
      products={catalog.products}
    >
      <CustomerAccountView
        configured={settings.configured}
        user={userData}
        profile={profile}
        addresses={addresses}
        orders={orders}
        notifications={notifications}
      />
    </StorefrontShell>
  );
}
