import React from 'react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getCatalogData, getStorefrontSettings } from '@/lib/data/storefront';
import { StorefrontShell } from '@/components/layout/StorefrontShell';
import { CheckoutFlow } from '@/components/commerce/CheckoutFlow';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const [settings, catalog, supabase] = await Promise.all([
    getStorefrontSettings(),
    getCatalogData(),
    createServerSupabaseClient(),
  ]);

  let initialUser: {
    fullName: string;
    email: string;
    whatsappNumber: string;
    defaultAddress?: string;
  } | null = null;

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const [{ data: profile }, { data: addr }] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name, email, whatsapp_number')
          .eq('id', user.id)
          .maybeSingle(),
        supabase
          .from('addresses')
          .select('address_line')
          .eq('user_id', user.id)
          .eq('is_default', true)
          .maybeSingle(),
      ]);

      initialUser = {
        fullName: profile?.full_name || '',
        email: profile?.email || user.email || '',
        whatsappNumber: profile?.whatsapp_number || '',
        defaultAddress: addr?.address_line || '',
      };
    }
  }

  return (
    <StorefrontShell
      announcement={settings.announcement}
      contact={settings.contact}
      products={catalog.products}
    >
      <CheckoutFlow initialUser={initialUser} configured={settings.configured} />
    </StorefrontShell>
  );
}
