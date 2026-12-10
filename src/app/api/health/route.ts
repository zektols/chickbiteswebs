import { NextResponse } from 'next/server';
import { isSupabaseAdminConfigured, isSupabaseConfigured } from '@/lib/supabase/config';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function GET() {
  const supabaseConfigured = isSupabaseConfigured();
  const adminConfigured = isSupabaseAdminConfigured();

  let databaseReachable = false;
  if (adminConfigured) {
    const admin = createAdminSupabaseClient();
    if (admin) {
      const { error } = await admin.from('product_categories').select('id').limit(1);
      databaseReachable = !error;
    }
  }

  return NextResponse.json({
    ok: true,
    brand: 'CHICKBITES',
    supabaseConfigured,
    adminConfigured,
    databaseReachable,
    timestamp: new Date().toISOString(),
  });
}
