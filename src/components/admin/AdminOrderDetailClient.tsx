'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, MessageCircle, Printer } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';
import {
  formatDateTimeID,
  formatExactIDR,
  formatOrderStatusLabel,
  formatPaymentStatusLabel,
  toWhatsAppUrl,
} from '@/lib/utils/format';
import { allowedNextStatuses } from '@/lib/orders/transitions';
import type { OrderStatus } from '@/lib/types/commerce';

export function AdminOrderDetailClient({
  order,
  signedProofUrl,
}: {
  order: {
    id: string;
    order_number: string;
    customer_name: string;
    whatsapp_number: string;
    email: string;
    fulfillment_type: string;
    delivery_address: string;
    order_notes: string;
    subtotal: number;
    delivery_fee: number;
    discount_amount: number;
    grand_total: number;
    payment_status: string;
    order_status: string;
    internal_notes: string;
    cancellation_reason: string;
    created_at: string;
    items: Array<{
      id: string;
      product_name: string;
      variant_name: string;
      quantity: number;
      unit_price: number;
      subtotal: number;
    }>;
    history: Array<{
      id: string;
      from_status: string | null;
      to_status: string;
      note: string;
      actor_role: string;
      created_at: string;
    }>;
  };
  signedProofUrl: string | null;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [notes, setNotes] = useState(order.internal_notes || '');
  const [cancelReason, setCancelReason] = useState('');
  const [busy, setBusy] = useState(false);

  const updateOrder = async (nextStatus?: string, markRefunded = false) => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          nextStatus,
          cancellationReason: nextStatus === 'cancelled' ? cancelReason : undefined,
          internalNotes: notes,
          markRefunded,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast('Gagal Update', json.error || 'Terjadi kesalahan', 'error');
      } else {
        showToast('Order Diperbarui');
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4A2615]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Orders
        </Link>

        <div className="flex flex-wrap gap-2">
          <a
            href={toWhatsAppUrl(
              order.whatsapp_number,
              `Halo ${order.customer_name}, ini admin ChickBites terkait pesanan ${order.order_number}.`
            )}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#4A2615]/20 bg-[#FFFFFF] px-4 py-2 text-xs font-bold text-[#4A2615]"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#E97826]" />
            Chat WhatsApp
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A2615] px-4 py-2 text-xs font-bold text-[#FFF8EB]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Receipt
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#4A2615]/10 pb-5">
          <div>
            <p className="font-mono-code text-2xl font-extrabold text-[#4A2615]">
              {order.order_number}
            </p>
            <p className="text-xs text-[#24201D]/65">
              {formatDateTimeID(order.created_at)} • {order.fulfillment_type.toUpperCase()}
            </p>
          </div>
          <div className="text-right">
            <span className="inline-block rounded-full bg-[#FFD45D]/40 px-3 py-1 text-xs font-bold text-[#4A2615]">
              {formatOrderStatusLabel(order.order_status)}
            </span>
            <p className="mt-1 text-xs text-[#24201D]/70">
              Payment: {formatPaymentStatusLabel(order.payment_status)}
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-1 text-xs">
            <p className="font-bold uppercase tracking-wider text-[#4A2615]/60">
              Customer Info
            </p>
            <p className="text-sm font-bold text-[#4A2615]">{order.customer_name}</p>
            <p>WA: {order.whatsapp_number}</p>
            {order.email && <p>Email: {order.email}</p>}
            {order.delivery_address && <p>Alamat: {order.delivery_address}</p>}
            {order.order_notes && <p>Catatan: {order.order_notes}</p>}
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-bold uppercase tracking-wider text-[#4A2615]/60">
              Order Items
            </p>
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between">
                <span>
                  {item.product_name} ({item.variant_name}) × {item.quantity}
                </span>
                <span className="font-bold">{formatExactIDR(item.subtotal)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-[#4A2615]/10 pt-2 text-sm font-extrabold text-[#4A2615]">
              <span>Grand Total</span>
              <span className="text-[#E97826]">{formatExactIDR(order.grand_total)}</span>
            </div>
          </div>
        </div>

        {signedProofUrl && (
          <div className="no-print border-t border-[#4A2615]/10 pt-5">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#4A2615]">
              Bukti Pembayaran Terbaru
            </p>
            <a
              href={signedProofUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-block rounded-full bg-[#FFF8EB] px-4 py-2 text-xs font-bold text-[#E97826] underline"
            >
              Buka Dokumen / Preview Bukti Pembayaran ↗
            </a>
          </div>
        )}
      </div>

      {/* Lifecycle Actions */}
      <div className="no-print grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#4A2615]">
            Aksi Lifecycle Pesanan
          </h2>
          <div className="flex flex-wrap gap-2">
            {[
              { status: 'confirmed', label: 'Confirm Order' },
              { status: 'preparing', label: 'Mark Preparing' },
              { status: 'ready', label: 'Mark Ready' },
              { status: 'completed', label: 'Mark Completed' },
            ]
              .filter((btn) =>
                allowedNextStatuses(order.order_status as OrderStatus, order.payment_status).includes(
                  btn.status as OrderStatus
                )
              )
              .map((btn) => (
              <button
                key={btn.status}
                type="button"
                disabled={busy}
                onClick={() => updateOrder(btn.status)}
                className="rounded-full bg-[#4A2615] px-4 py-2 text-xs font-bold text-[#FFF8EB] hover:bg-[#E97826] disabled:opacity-50"
              >
                {btn.label}
              </button>
            ))}
            {allowedNextStatuses(order.order_status as OrderStatus, order.payment_status).filter(
              (st) => st !== 'cancelled'
            ).length === 0 && (
              <p className="text-xs text-[#24201D]/60">
                Tidak ada langkah lanjutan untuk status ini.
              </p>
            )}
            {order.order_status === 'cancelled' && order.payment_status === 'paid' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => updateOrder(undefined, true)}
                className="rounded-full border border-[#E97826] px-4 py-2 text-xs font-bold text-[#E97826] disabled:opacity-50"
              >
                Tandai Sudah Refund
              </button>
            )}
          </div>

          <div className="border-t border-[#4A2615]/10 pt-4 space-y-2">
            <label className="block text-xs font-bold text-[#4A2615]">
              Catatan Internal Admin
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] p-3 text-xs"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => updateOrder()}
              className="rounded-full border border-[#4A2615]/20 px-4 py-2 text-xs font-bold text-[#4A2615]"
            >
              Simpan Catatan Internal
            </button>
          </div>

          {['completed', 'cancelled'].includes(order.order_status) ? null : (
          <div className="border-t border-[#4A2615]/10 pt-4 space-y-2">
            <label className="block text-xs font-bold text-red-700">
              Batalkan Pesanan (Alasan Wajib)
            </label>
            <div className="flex gap-2">
              <input
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Alasan pembatalan..."
                className="flex-1 rounded-xl border border-red-200 bg-red-50/40 px-3 py-2 text-xs"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => updateOrder('cancelled')}
                className="rounded-full bg-red-600 px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-red-700"
              >
                Cancel Order
              </button>
            </div>
          </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-3">
          <h2 className="font-display text-xl font-bold text-[#4A2615]">
            Audit Timeline
          </h2>
          <div className="space-y-3 max-h-72 overflow-y-auto">
            {order.history.map((h) => (
              <div key={h.id} className="border-l-2 border-[#E97826]/40 pl-3 text-xs">
                <p className="font-bold text-[#4A2615]">
                  {formatOrderStatusLabel(h.to_status)}
                </p>
                <p className="text-[#24201D]/75">{h.note}</p>
                <p className="text-[10px] text-[#24201D]/55">
                  {formatDateTimeID(h.created_at)} • {h.actor_role}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
