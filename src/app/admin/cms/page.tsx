import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getStorefrontSettings } from '@/lib/data/storefront';
import { CmsManager } from '@/components/admin/CmsManager';

export const dynamic = 'force-dynamic';

export default async function AdminCmsPage() {
  const adminUser = await getAuthenticatedAdmin('cms');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const [settings, hpRes] = await Promise.all([
    getStorefrontSettings(),
    admin
      ? admin.from('homepage_content').select('*').order('sort_order', { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  return (
    <CmsManager
      sections={hpRes.data ?? []}
      announcement={settings.announcement}
      about={settings.about}
    />
  );
}
