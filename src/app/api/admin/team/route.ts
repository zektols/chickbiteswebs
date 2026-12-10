import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { recordActivityLog } from '@/lib/auth/audit';

export async function GET() {
  const adminUser = await getAuthenticatedAdmin('team');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden (Super Admin only)' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ members: [] });

  const { data } = await admin
    .from('user_roles')
    .select(
      `
      *,
      profile:profiles!user_roles_user_id_fkey(id, full_name, email, whatsapp_number, status)
    `
    )
    .in('role', ['super_admin', 'admin', 'order_manager', 'content_manager'])
    .order('created_at', { ascending: false });

  return NextResponse.json({ members: data ?? [] });
}

export async function POST(request: Request) {
  const adminUser = await getAuthenticatedAdmin('team');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden (Super Admin only)' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const body = await request.json();
  const { email, fullName, password, role } = body as {
    email: string;
    fullName: string;
    password?: string;
    role: 'super_admin' | 'admin' | 'order_manager' | 'content_manager';
  };

  if (!email || !role) {
    return NextResponse.json({ error: 'Email dan role wajib diisi' }, { status: 400 });
  }

  // Check if profile already exists
  const { data: existingProfile } = await admin
    .from('profiles')
    .select('id')
    .eq('email', email.trim())
    .maybeSingle();

  let targetUserId = existingProfile?.id;

  if (!targetUserId) {
    if (!password || password.length < 8) {
      return NextResponse.json(
        { error: 'Password minimal 8 karakter untuk membuat akun admin baru.' },
        { status: 400 }
      );
    }
    const { data: created, error } = await admin.auth.admin.createUser({
      email: email.trim(),
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName || email },
    });
    if (error || !created.user) {
      return NextResponse.json({ error: error?.message || 'Gagal membuat user' }, { status: 500 });
    }
    targetUserId = created.user.id;
  }

  await admin.from('user_roles').upsert(
    {
      user_id: targetUserId,
      role,
      is_active: true,
      assigned_by: adminUser.userId,
    },
    { onConflict: 'user_id,role' }
  );

  await recordActivityLog({
    actorId: adminUser.userId,
    actorEmail: adminUser.email,
    actorRole: adminUser.primaryRole,
    action: 'assign_team_role',
    entityType: 'user_roles',
    entityId: targetUserId,
    details: { email, role },
  });

  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  const adminUser = await getAuthenticatedAdmin('team');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const body = await request.json();
  const { roleId, isActive, role } = body;

  await admin
    .from('user_roles')
    .update({
      ...(typeof isActive === 'boolean' ? { is_active: isActive } : {}),
      ...(role ? { role } : {}),
    })
    .eq('id', roleId);

  await recordActivityLog({
    actorId: adminUser.userId,
    actorEmail: adminUser.email,
    actorRole: adminUser.primaryRole,
    action: 'update_team_role',
    entityType: 'user_roles',
    entityId: roleId,
    details: { isActive, role },
  });

  return NextResponse.json({ ok: true });
}
