import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';

export async function PATCH(request: Request) {
  const adminUser = await getAuthenticatedAdmin('overview');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ ok: true });

  const body = await request.json();
  if (body?.id) {
    await admin.from('admin_notifications').update({ is_read: true }).eq('id', body.id);
  } else {
    await admin.from('admin_notifications').update({ is_read: true }).eq('is_read', false);
  }
  return NextResponse.json({ ok: true });
}
