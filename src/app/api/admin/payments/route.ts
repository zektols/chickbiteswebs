import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createCustomerNotification, recordActivityLog } from '@/lib/auth/audit';

export async function GET(request: Request) {
  const adminUser = await getAuthenticatedAdmin('payments');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ payments: [] });

  const { searchParams } = new URL(request.url);
  const proofPath = searchParams.get('proofPath');

  // Generate authorized temporary signed URL for private payment proof
  if (proofPath) {
    const { data, error } = await admin.storage
      .from('payment-proofs')
      .createSignedUrl(proofPath, 120);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ signedUrl: data.signedUrl });
  }

  const { data, error } = await admin
    .from('payments')
    .select(
      `
      *,
      order:orders(id, order_number, user_id, customer_name, whatsapp_number, grand_total, order_status, created_at),
      proofs:payment_proofs(id, storage_path, file_name, mime_type, file_size, is_latest, created_at)
    `
    )
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ payments: data ?? [] });
}

export async function PATCH(request: Request) {
  const adminUser = await getAuthenticatedAdmin('payments');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const body = await request.json();
  const { paymentId, action, reason, internalNotes } = body as {
    paymentId: string;
    action: 'approve' | 'reject' | 'request_new_proof' | 'save_notes';
    reason?: string;
    internalNotes?: string;
  };

  if (!paymentId || !action) {
    return NextResponse.json({ error: 'Parameter tidak lengkap' }, { status: 400 });
  }

  const { data: payment } = await admin
    .from('payments')
    .select('*, order:orders(*)')
    .eq('id', paymentId)
    .maybeSingle();

  if (!payment) return NextResponse.json({ error: 'Pembayaran tidak ditemukan' }, { status: 404 });

  const order = Array.isArray(payment.order) ? payment.order[0] : payment.order;
  if (!order) return NextResponse.json({ error: 'Order terkait tidak ditemukan' }, { status: 404 });

  if (action === 'save_notes') {
    await admin
      .from('payments')
      .update({ internal_notes: internalNotes ?? '' })
      .eq('id', payment.id);
    return NextResponse.json({ ok: true });
  }

  if (action === 'approve') {
    await admin
      .from('payments')
      .update({
        payment_status: 'paid',
        verification_status: 'approved',
        verified_by: adminUser.userId,
        verified_at: new Date().toISOString(),
        rejection_reason: '',
        internal_notes: internalNotes ?? payment.internal_notes,
      })
      .eq('id', payment.id);

    await admin
      .from('orders')
      .update({
        payment_status: 'paid',
        order_status: 'confirmed',
      })
      .eq('id', order.id);

    await admin.from('order_status_history').insert({
      order_id: order.id,
      from_status: order.order_status,
      to_status: 'confirmed',
      note: `Pembayaran QRIS disetujui oleh ${adminUser.fullName}. Pesanan dikonfirmasi.`,
      actor_id: adminUser.userId,
      actor_role: adminUser.primaryRole,
    });

    await createCustomerNotification({
      userId: order.user_id,
      type: 'payment_approved',
      title: `Pembayaran ${order.order_number} Disetujui`,
      message: 'Pembayaranmu telah diverifikasi. Pesanan sedang dikonfirmasi!',
      linkUrl: `/account/orders/${order.order_number}`,
    });
  } else if (action === 'reject' || action === 'request_new_proof') {
    if (!reason || reason.trim().length < 3) {
      return NextResponse.json(
        { error: 'Alasan penolakan / permintaan bukti baru wajib diisi.' },
        { status: 400 }
      );
    }

    await admin
      .from('payments')
      .update({
        payment_status: 'rejected',
        verification_status: action === 'reject' ? 'rejected' : 'new_proof_requested',
        verified_by: adminUser.userId,
        verified_at: new Date().toISOString(),
        rejection_reason: reason.trim(),
        internal_notes: internalNotes ?? payment.internal_notes,
      })
      .eq('id', payment.id);

    await admin
      .from('orders')
      .update({
        payment_status: 'rejected',
        order_status: 'payment_rejected',
      })
      .eq('id', order.id);

    await admin.from('order_status_history').insert({
      order_id: order.id,
      from_status: order.order_status,
      to_status: 'payment_rejected',
      note: `Pembayaran ditolak (${adminUser.fullName}): ${reason.trim()}`,
      actor_id: adminUser.userId,
      actor_role: adminUser.primaryRole,
    });

    await createCustomerNotification({
      userId: order.user_id,
      type: 'payment_rejected',
      title: `Bukti Pembayaran ${order.order_number} Ditolak`,
      message: `Alasan: ${reason.trim()}. Silakan unggah ulang bukti pembayaran.`,
      linkUrl: `/orders/${order.order_number}/pay`,
    });
  }

  await recordActivityLog({
    actorId: adminUser.userId,
    actorEmail: adminUser.email,
    actorRole: adminUser.primaryRole,
    action: `payment_${action}`,
    entityType: 'payments',
    entityId: payment.payment_number,
    details: { orderNumber: order.order_number, reason },
  });

  return NextResponse.json({ ok: true });
}
