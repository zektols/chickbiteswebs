import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { recordActivityLog } from '@/lib/auth/audit';

const ALLOWED_MEDIA_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
]);
const MAX_MEDIA_BYTES = 25 * 1024 * 1024; // 25MB

export async function GET() {
  const adminUser = await getAuthenticatedAdmin('media');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ media: [] });

  const { data } = await admin
    .from('media_library')
    .select('*')
    .order('created_at', { ascending: false });

  return NextResponse.json({ media: data ?? [] });
}

export async function POST(request: Request) {
  const adminUser = await getAuthenticatedAdmin('media');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const formData = await request.formData();
  const file = formData.get('file');
  const folder = String(formData.get('folder') || 'general').replace(/[^a-z0-9_-]/gi, '');
  const altText = String(formData.get('altText') || '');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File wajib dipilih' }, { status: 400 });
  }
  if (!ALLOWED_MEDIA_MIME.has(file.type)) {
    return NextResponse.json(
      { error: 'Hanya mendukung JPG, PNG, WEBP, dan MP4.' },
      { status: 400 }
    );
  }
  if (file.size > MAX_MEDIA_BYTES) {
    return NextResponse.json({ error: 'Ukuran maksimal 25MB.' }, { status: 400 });
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'bin';
  const storagePath = `${folder || 'general'}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadErr } = await admin.storage
    .from('public-media')
    .upload(storagePath, buffer, { contentType: file.type, upsert: false });

  if (uploadErr) {
    return NextResponse.json({ error: uploadErr.message }, { status: 500 });
  }

  const { data: pub } = admin.storage.from('public-media').getPublicUrl(storagePath);

  const { data: record, error } = await admin
    .from('media_library')
    .insert({
      file_name: file.name,
      storage_path: storagePath,
      public_url: pub.publicUrl,
      file_type: file.type.startsWith('video/') ? 'video' : 'image',
      mime_type: file.type,
      file_size: file.size,
      folder: folder || 'general',
      alt_text: altText,
      uploaded_by: adminUser.userId,
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await recordActivityLog({
    actorId: adminUser.userId,
    actorEmail: adminUser.email,
    actorRole: adminUser.primaryRole,
    action: 'upload_media',
    entityType: 'media_library',
    entityId: record.id,
    details: { fileName: file.name, folder },
  });

  return NextResponse.json({ item: record });
}

export async function PATCH(request: Request) {
  const adminUser = await getAuthenticatedAdmin('media');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const body = await request.json();
  if (!body?.id) return NextResponse.json({ error: 'id wajib' }, { status: 400 });

  await admin
    .from('media_library')
    .update({
      file_name: body.file_name,
      folder: body.folder,
      alt_text: body.alt_text,
    })
    .eq('id', body.id);

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const adminUser = await getAuthenticatedAdmin('media');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id wajib' }, { status: 400 });

  const { data: item } = await admin
    .from('media_library')
    .select('storage_path')
    .eq('id', id)
    .maybeSingle();

  if (item?.storage_path) {
    await admin.storage.from('public-media').remove([item.storage_path]);
  }
  await admin.from('media_library').delete().eq('id', id);

  return NextResponse.json({ ok: true });
}
