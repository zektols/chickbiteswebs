import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { MediaLibraryManager } from '@/components/admin/MediaLibraryManager';

export const dynamic = 'force-dynamic';

export default async function AdminMediaPage() {
  const adminUser = await getAuthenticatedAdmin('media');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const { data } = admin
    ? await admin.from('media_library').select('*').order('created_at', { ascending: false })
    : { data: [] };

  return <MediaLibraryManager initialMedia={data ?? []} />;
}
