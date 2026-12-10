import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';

export async function DELETE(request: Request) {
  const adminUser = await getAuthenticatedAdmin('survey');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id wajib' }, { status: 400 });

  await admin.from('survey_responses').delete().eq('id', id);
  return NextResponse.json({ ok: true });
}
