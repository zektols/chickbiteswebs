import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { PromotionsManager } from '@/components/admin/PromotionsManager';

export const dynamic = 'force-dynamic';

export default async function AdminPromotionsPage() {
  const adminUser = await getAuthenticatedAdmin('cms');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const [pRes, dRes] = admin
    ? await Promise.all([
        admin.from('promotions').select('*').order('created_at', { ascending: false }),
        admin.from('discount_codes').select('*').order('created_at', { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }];

  return <PromotionsManager promotions={pRes.data ?? []} discounts={dRes.data ?? []} />;
}
