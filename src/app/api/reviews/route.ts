import { rateLimit } from '@/lib/security/rate-limit';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { reviewSchema } from '@/lib/utils/validation';

export async function POST(request: Request) {
  const limited = rateLimit(request, 'reviews:create', 5, 600000);
  if (limited) return limited;

  const admin = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();
  if (!admin || !supabase) {
    return NextResponse.json(
      { error: 'Database Supabase belum dikonfigurasi.' },
      { status: 503 }
    );
  }

  const body = await request.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Ulasan tidak valid' },
      { status: 400 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await admin.from('reviews').insert({
    product_id: parsed.data.productId ?? null,
    user_id: user?.id ?? null,
    customer_name: parsed.data.customerName,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
    status: 'pending',
    is_featured: false,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
