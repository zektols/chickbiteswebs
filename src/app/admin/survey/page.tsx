import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { SurveyAnalyticsView } from '@/components/admin/SurveyAnalyticsView';

export const dynamic = 'force-dynamic';

export default async function AdminSurveyPage() {
  const adminUser = await getAuthenticatedAdmin('survey');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const { data } = admin
    ? await admin.from('survey_responses').select('*').order('created_at', { ascending: false })
    : { data: [] };

  return <SurveyAnalyticsView responses={data ?? []} />;
}
