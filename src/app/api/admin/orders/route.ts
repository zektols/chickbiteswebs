import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createCustomerNotification, recordActivityLog } from '@/lib/auth/audit';
import { canTransition } from '@/lib/orders/transitions';
import type { OrderStatus } from '@/lib/types/commerce';

export async function GET(request: Request) {
  const adminUser = await getAuthenticatedAdmin('orders');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ orders: [] });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');

  let query = admin
    .from('orders')
    .select(
      `
      *,
      items:order_items(*),
      payment:payments(*),
      proofs:payment_proofs(id, file_name, mime_type, storage_path, is_latest, created_at),
      history:order_status_history(*)
    `
    )
    .order('created_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('order_status', status);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ orders: data ?? [] });
}

export async function PATCH(request: Request) {
  const adminUser = await getAuthenticatedAdmin('orders');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const body = await request.json();
  const { orderId, nextStatus, cancellationReason, internalNotes, markRefunded } = body as {
    orderId: string;
    markRefunded?: boolean;
    nextStatus?: string;
    cancellationReason?: string;
    internalNotes?: string;
  };

  if (!orderId) {
    return NextResponse.json({ error: 'orderId wajib diisi' }, { status: 400 });
  }

  const { data: order } = await admin
    .from('orders')
    .select('*, items:order_items(*)')
    .eq('id', orderId)
    .maybeSingle();

  if (!order) return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });

  const updates: Record<string, unknown> = {};
  if (typeof internalNotes === 'string') {
    updates.internal_notes = internalNotes;
  }

  if (markRefunded) {
    if (order.payment_status !== 'paid' || order.order_status !== 'cancelled') {
      return NextResponse.json(
        { error: 'Refund hanya bisa ditandai untuk pesanan lunas yang sudah dibatalkan.' },
        { status: 400 }
      );
    }
    updates.payment_status = 'refunded';
    await admin.from('payments').update({ payment_status: 'refunded' }).eq('order_id', order.id);
    await admin.from('order_status_history').insert({
      order_id: order.id,
      from_status: order.order_status,
      to_status: order.order_status,
      note: `Dana dikembalikan (refund) oleh ${adminUser.fullName}`,
      actor_id: adminUser.userId,
      actor_role: adminUser.primaryRole,
    });
    await createCustomerNotification({
      userId: order.user_id,
      type: 'payment_refunded',
      title: `Refund Pesanan ${order.order_number}`,
      message: 'Pembayaran pesananmu telah dikembalikan.',
      linkUrl: `/account/orders/${order.order_number}`,
    });
  }

  if (nextStatus && nextStatus !== order.order_status) {
    if (!canTransition(order.order_status as OrderStatus, nextStatus as OrderStatus, order.payment_status)) {
      return NextResponse.json(
        { error: `Perubahan status dari "${order.order_status}" ke "${nextStatus}" tidak diizinkan.` },
        { status: 409 }
      );
    }
    if (nextStatus === 'cancelled' && (!cancellationReason || cancellationReason.trim().length < 3)) {
      return NextResponse.json(
        { error: 'Alasan pembatalan wajib diisi minimal 3 karakter.' },
        { status: 400 }
      );
    }

    updates.order_status = nextStatus;
    if (nextStatus === 'cancelled') {
      updates.cancellation_reason = cancellationReason?.trim() || '';
    }

    // Inventory settlement on completed / cancelled
    const items = (order.items as Array<{
      product_id: string | null;
      variant_id: string | null;
      quantity: number;
    }>) ?? [];

    if (nextStatus === 'completed' && order.order_status !== 'completed') {
      for (const item of items) {
        if (!item.product_id) continue;
        const { data: inv } = await admin
          .from('inventory')
          .select('*')
          .eq('product_id', item.product_id)
          .maybeSingle();
        if (inv) {
          const newStock = Math.max(0, inv.stock_quantity - item.quantity);
          const newReserved = Math.max(0, inv.reserved_quantity - item.quantity);
          await admin
            .from('inventory')
            .update({ stock_quantity: newStock, reserved_quantity: newReserved })
            .eq('id', inv.id);
          await admin.from('inventory_movements').insert({
            inventory_id: inv.id,
            product_id: item.product_id,
            variant_id: item.variant_id,
            movement_type: 'sale',
            quantity_delta: -item.quantity,
            previous_quantity: inv.stock_quantity,
            new_quantity: newStock,
            reason: `Order ${order.order_number} Completed`,
            actor_id: adminUser.userId,
          });
        }
      }
    } else if (nextStatus === 'cancelled' && order.order_status !== 'cancelled') {
      for (const item of items) {
        if (!item.product_id) continue;
        const { data: inv } = await admin
          .from('inventory')
          .select('*')
          .eq('product_id', item.product_id)
          .maybeSingle();
        if (inv) {
          const newReserved = Math.max(0, inv.reserved_quantity - item.quantity);
          await admin
            .from('inventory')
            .update({ reserved_quantity: newReserved })
            .eq('id', inv.id);
          await admin.from('inventory_movements').insert({
            inventory_id: inv.id,
            product_id: item.product_id,
            variant_id: item.variant_id,
            movement_type: 'release',
            quantity_delta: item.quantity,
            previous_quantity: inv.stock_quantity - inv.reserved_quantity,
            new_quantity: inv.stock_quantity - newReserved,
            reason: `Released from Cancelled Order ${order.order_number}`,
            actor_id: adminUser.userId,
          });
        }
      }
    }

    await admin.from('order_status_history').insert({
      order_id: order.id,
      from_status: order.order_status,
      to_status: nextStatus,
      note:
        nextStatus === 'cancelled'
          ? `Dibatalkan admin: ${cancellationReason}`
          : `Status diperbarui oleh ${adminUser.fullName}`,
      actor_id: adminUser.userId,
      actor_role: adminUser.primaryRole,
    });

    await createCustomerNotification({
      userId: order.user_id,
      type: `order_${nextStatus}`,
      title: `Update Pesanan ${order.order_number}`,
      message: `Status pesananmu sekarang: ${nextStatus}.`,
      linkUrl: `/account/orders/${order.order_number}`,
    });
  }

  await admin.from('orders').update(updates).eq('id', order.id);

  await recordActivityLog({
    actorId: adminUser.userId,
    actorEmail: adminUser.email,
    actorRole: adminUser.primaryRole,
    action: markRefunded
      ? 'mark_order_refunded'
      : nextStatus
        ? `update_order_status:${nextStatus}`
        : 'update_order_notes',
    entityType: 'orders',
    entityId: order.order_number,
    details: { nextStatus, cancellationReason },
  });

  return NextResponse.json({ ok: true });
}
