import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';

export async function GET() {
  const adminUser = await getAuthenticatedAdmin('overview');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ notifications: [] });

  const { data } = await admin
    .from('admin_notifications')
    .select('id, title, message, is_read, created_at, related_entity, related_id')
    .order('created_at', { ascending: false })
    .limit(30);

  return NextResponse.json({ notifications: data ?? [] });
}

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
