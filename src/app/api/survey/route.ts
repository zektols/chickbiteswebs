import { rateLimit } from '@/lib/security/rate-limit';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { surveySchema } from '@/lib/utils/validation';
import { createAdminNotification } from '@/lib/auth/audit';

function computeRecommendation(preferred: string, flavor?: string): string {
  if (preferred === 'Es Teh') return 'es-teh';
  switch (flavor) {
    case 'Original':
      return 'cilin-original';
    case 'Balado':
      return 'cilin-balado';
    case 'Keju':
      return 'cilin-keju';
    case 'BBQ':
      return 'cilin-bbq';
    case 'Rumput Laut':
      return 'cilin-rumput-laut';
    case 'Jagung Manis':
      return 'cilin-jagung-manis';
    default:
      return 'cilin-balado';
  }
}

export async function POST(request: Request) {
  const limited = rateLimit(request, 'survey:submit', 5, 600000);
  if (limited) return limited;

  const body = await request.json();
  const parsed = surveySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Jawaban survey belum lengkap' },
      { status: 400 }
    );
  }

  const recommendedSlug = computeRecommendation(
    parsed.data.preferredProduct,
    parsed.data.favoriteCilinFlavor
  );

  const admin = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();

  if (admin && supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await admin.from('survey_responses').insert({
      user_id: user?.id ?? null,
      full_name: parsed.data.fullName,
      email: parsed.data.email || '',
      preferred_product: parsed.data.preferredProduct,
      favorite_cilin_flavor: parsed.data.favoriteCilinFlavor || '',
      snack_frequency: parsed.data.snackFrequency,
      reason: parsed.data.reason,
      recommended_product_slug: recommendedSlug,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await createAdminNotification({
      type: 'new_survey',
      title: 'Respon Find Your Match Baru',
      message: `${parsed.data.fullName} memilih ${parsed.data.preferredProduct}${parsed.data.favoriteCilinFlavor ? ` (${parsed.data.favoriteCilinFlavor})` : ''}.`,
      relatedEntity: 'survey_responses',
    });
  }

  return NextResponse.json({
    ok: true,
    recommendedSlug,
    savedToDatabase: Boolean(admin),
  });
}
