import { rateLimit } from '@/lib/security/rate-limit';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import {
  createAdminNotification,
  createCustomerNotification,
} from '@/lib/auth/audit';

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(request: Request) {
  const limited = rateLimit(request, 'payments:proof', 8, 600000);
  if (limited) return limited;

  const admin = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();
  if (!admin || !supabase) {
    return NextResponse.json({ error: 'Database belum dikonfigurasi' }, { status: 503 });
  }

  const formData = await request.formData();
  const orderNumber = String(formData.get('orderNumber') || '').trim();
  const file = formData.get('file');

  if (!orderNumber || !(file instanceof File)) {
    return NextResponse.json(
      { error: 'Order number dan file bukti pembayaran wajib disertakan.' },
      { status: 400 }
    );
  }

  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json(
      { error: 'Format file tidak didukung. Gunakan JPG, JPEG, PNG, WEBP, atau PDF.' },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_SIZE_BYTES) {
    return NextResponse.json(
      { error: 'Ukuran file maksimal 5MB.' },
      { status: 400 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: order } = await admin
    .from('orders')
    .select('*, payment:payments(*)')
    .eq('order_number', orderNumber)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
  }

  if (order.user_id && user && order.user_id !== user.id) {
    return NextResponse.json({ error: 'Tidak berhak mengakses pesanan ini.' }, { status: 403 });
  }

  if (order.order_status === 'cancelled' || order.order_status === 'completed') {
    return NextResponse.json(
      { error: 'Pesanan ini tidak lagi menerima bukti pembayaran.' },
      { status: 400 }
    );
  }

  const payment = Array.isArray(order.payment) ? order.payment[0] : order.payment;
  if (!payment) {
    return NextResponse.json({ error: 'Data pembayaran tidak ditemukan.' }, { status: 404 });
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safePath = `${order.order_number}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadErr } = await admin.storage
    .from('payment-proofs')
    .upload(safePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json(
      { error: `Gagal mengunggah file ke private storage: ${uploadErr.message}` },
      { status: 500 }
    );
  }

  // Mark previous proofs as not latest
  await admin
    .from('payment_proofs')
    .update({ is_latest: false })
    .eq('order_id', order.id);

  await admin.from('payment_proofs').insert({
    payment_id: payment.id,
    order_id: order.id,
    storage_path: safePath,
    file_name: file.name,
    mime_type: file.type,
    file_size: file.size,
    uploaded_by: user?.id ?? null,
    is_latest: true,
  });

  // Update payment & order to under verification (NEVER auto-paid)
  await admin
    .from('payments')
    .update({
      payment_status: 'under_verification',
      verification_status: 'under_review',
    })
    .eq('id', payment.id);

  const prevStatus = order.order_status;
  await admin
    .from('orders')
    .update({
      payment_status: 'under_verification',
      order_status: 'payment_under_verification',
    })
    .eq('id', order.id);

  await admin.from('order_status_history').insert({
    order_id: order.id,
    from_status: prevStatus,
    to_status: 'payment_under_verification',
    note: `Bukti pembayaran "${file.name}" diunggah. Menunggu verifikasi admin.`,
    actor_id: user?.id ?? null,
    actor_role: user ? 'customer' : 'guest',
  });

  await Promise.all([
    createAdminNotification({
      type: 'payment_proof_uploaded',
      title: `Verifikasi Pembayaran ${order.order_number}`,
      message: `${order.customer_name} mengunggah bukti pembayaran (${file.name}).`,
      relatedEntity: 'payments',
      relatedId: payment.id,
    }),
    createCustomerNotification({
      userId: order.user_id,
      type: 'payment_proof_received',
      title: `Bukti Pembayaran ${order.order_number} Diterima`,
      message: 'Tim ChickBites sedang memverifikasi pembayaranmu.',
      linkUrl: `/account/orders/${order.order_number}`,
    }),
  ]);

  return NextResponse.json({
    ok: true,
    fileName: file.name,
    paymentStatus: 'under_verification',
    orderStatus: 'payment_under_verification',
  });
}
