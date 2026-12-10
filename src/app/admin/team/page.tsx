import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { TeamAccessManager } from '@/components/admin/TeamAccessManager';

export const dynamic = 'force-dynamic';

export default async function AdminTeamPage() {
  const adminUser = await getAuthenticatedAdmin('team');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const { data } = admin
    ? await admin
        .from('user_roles')
        .select('*, profile:profiles!user_roles_user_id_fkey(id, full_name, email)')
        .in('role', ['super_admin', 'admin', 'order_manager', 'content_manager'])
    : { data: [] };

  const members = (data ?? []).map((r) => ({
    ...r,
    profile: Array.isArray(r.profile) ? r.profile[0] ?? null : r.profile,
  }));

  return <TeamAccessManager members={members} />;
}
