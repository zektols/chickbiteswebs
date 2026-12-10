import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { getStorefrontSettings } from '@/lib/data/storefront';
import { SettingsManager } from '@/components/admin/SettingsManager';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const adminUser = await getAuthenticatedAdmin('settings');
  if (!adminUser) redirect('/admin');

  const settings = await getStorefrontSettings();
  return <SettingsManager initialQris={settings.qris} initialContact={settings.contact} />;
}
