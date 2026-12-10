import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ReviewsManager } from '@/components/admin/ReviewsManager';

export const dynamic = 'force-dynamic';

export default async function AdminReviewsPage() {
  const adminUser = await getAuthenticatedAdmin('cms');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const { data } = admin
    ? await admin.from('reviews').select('*').order('created_at', { ascending: false })
    : { data: [] };

  return <ReviewsManager reviews={data ?? []} />;
}
