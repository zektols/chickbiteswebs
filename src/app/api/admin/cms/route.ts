import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { recordActivityLog } from '@/lib/auth/audit';

export async function GET() {
  const adminUser = await getAuthenticatedAdmin('cms');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({
      homepage: [],
      settings: [],
      promotions: [],
      discounts: [],
      reviews: [],
    });
  }

  const [hp, ws, pr, dc, rv] = await Promise.all([
    admin.from('homepage_content').select('*').order('sort_order', { ascending: true }),
    admin.from('website_settings').select('*'),
    admin.from('promotions').select('*').order('created_at', { ascending: false }),
    admin.from('discount_codes').select('*').order('created_at', { ascending: false }),
    admin.from('reviews').select('*').order('created_at', { ascending: false }),
  ]);

  return NextResponse.json({
    homepage: hp.data ?? [],
    settings: ws.data ?? [],
    promotions: pr.data ?? [],
    discounts: dc.data ?? [],
    reviews: rv.data ?? [],
  });
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const { target } = body as { target: string };

  const requiredModule = target === 'qris_settings' ? 'settings' : 'cms';
  const adminUser = await getAuthenticatedAdmin(requiredModule);
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  if (target === 'website_setting' || target === 'qris_settings') {
    const { settingKey, value } = body as { settingKey: string; value: Record<string, unknown> };
    await admin
      .from('website_settings')
      .upsert(
        { setting_key: settingKey, value, updated_by: adminUser.userId },
        { onConflict: 'setting_key' }
      );
    await recordActivityLog({
      actorId: adminUser.userId,
      actorEmail: adminUser.email,
      actorRole: adminUser.primaryRole,
      action: `update_setting:${settingKey}`,
      entityType: 'website_settings',
      entityId: settingKey,
    });
    return NextResponse.json({ ok: true });
  }

  if (target === 'homepage_section') {
    const { sectionKey, title, subtitle, content, is_visible } = body;
    await admin
      .from('homepage_content')
      .upsert(
        { section_key: sectionKey, title, subtitle, content, is_visible },
        { onConflict: 'section_key' }
      );
    await recordActivityLog({
      actorId: adminUser.userId,
      actorEmail: adminUser.email,
      actorRole: adminUser.primaryRole,
      action: `update_homepage:${sectionKey}`,
      entityType: 'homepage_content',
      entityId: sectionKey,
    });
    return NextResponse.json({ ok: true });
  }

  if (target === 'review') {
    const { id, status, is_featured, deleteReview } = body;
    if (deleteReview) {
      await admin.from('reviews').delete().eq('id', id);
    } else {
      await admin.from('reviews').update({ status, is_featured }).eq('id', id);
    }
    return NextResponse.json({ ok: true });
  }

  if (target === 'promotion') {
    const { id, action, payload } = body;
    if (action === 'create') {
      await admin.from('promotions').insert(payload);
    } else if (action === 'toggle') {
      await admin.from('promotions').update({ is_active: payload.is_active }).eq('id', id);
    } else if (action === 'delete') {
      await admin.from('promotions').delete().eq('id', id);
    }
    return NextResponse.json({ ok: true });
  }

  if (target === 'discount') {
    const { id, action, payload } = body;
    if (action === 'create') {
      await admin.from('discount_codes').insert({
        ...payload,
        code: String(payload.code || '').toUpperCase().trim(),
      });
    } else if (action === 'toggle') {
      await admin.from('discount_codes').update({ is_active: payload.is_active }).eq('id', id);
    } else if (action === 'delete') {
      await admin.from('discount_codes').delete().eq('id', id);
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Target tidak dikenal' }, { status: 400 });
}
