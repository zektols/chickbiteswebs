import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { AdminRole } from '@/lib/types/commerce';
import { ADMIN_ROLES, ROLE_PERMISSIONS } from './roles';

export { ADMIN_ROLES, ROLE_PERMISSIONS };

export interface AuthenticatedAdmin {
  userId: string;
  email: string;
  fullName: string;
  roles: AdminRole[];
  primaryRole: AdminRole;
}

export async function getAuthenticatedAdmin(
  requiredModule?: keyof (typeof ROLE_PERMISSIONS)['super_admin']
): Promise<AuthenticatedAdmin | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const adminClient = createAdminSupabaseClient() ?? supabase;

  const [{ data: roleRows }, { data: profile }] = await Promise.all([
    adminClient
      .from('user_roles')
      .select('role, is_active')
      .eq('user_id', user.id)
      .eq('is_active', true),
    adminClient
      .from('profiles')
      .select('full_name, email, status')
      .eq('id', user.id)
      .maybeSingle(),
  ]);

  if (profile?.status && profile.status !== 'active') return null;

  const roles = (roleRows ?? [])
    .map((r) => r.role as AdminRole)
    .filter((r): r is AdminRole => ADMIN_ROLES.includes(r));

  if (roles.length === 0) return null;

  if (requiredModule) {
    const allowed = roles.some((role) => ROLE_PERMISSIONS[role]?.[requiredModule]);
    if (!allowed) return null;
  }

  const priority: AdminRole[] = ['super_admin', 'admin', 'order_manager', 'content_manager'];
  const primaryRole = priority.find((r) => roles.includes(r)) ?? roles[0];

  return {
    userId: user.id,
    email: profile?.email || user.email || '',
    fullName: profile?.full_name || user.email || 'Admin',
    roles,
    primaryRole,
  };
}
