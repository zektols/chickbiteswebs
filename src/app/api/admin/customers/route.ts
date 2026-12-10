import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';

export async function PATCH(request: Request) {
  const adminUser = await getAuthenticatedAdmin('customers');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const body = await request.json();
  const { customerId, status, internalNotes } = body;
  if (!customerId) return NextResponse.json({ error: 'customerId wajib' }, { status: 400 });

  await admin
    .from('customers')
    .update({ status, internal_notes: internalNotes })
    .eq('id', customerId);

  return NextResponse.json({ ok: true });
}
