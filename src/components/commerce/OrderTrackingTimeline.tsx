'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Circle,
  Clock,
  MessageCircle,
  Upload,
  XCircle,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/providers/ToastProvider';
import {
  formatDateTimeID,
  formatExactIDR,
  formatOrderStatusLabel,
  formatPaymentStatusLabel,
} from '@/lib/utils/format';

const TRACKING_STEPS = [
  { key: 'awaiting_payment', label: 'Awaiting Payment' },
  { key: 'payment_under_verification', label: 'Payment Under Verification' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready for Pickup / On Delivery' },
  { key: 'completed', label: 'Completed' },
];

export function OrderTrackingTimeline({
  order,
  allowCancelStatuses,
  whatsappUrl,
}: {
  order: {
    order_number: string;
    customer_name: string;
    whatsapp_number: string;
    fulfillment_type: string;
    delivery_address: string;
    subtotal: number;
    delivery_fee: number;
    discount_amount: number;
    grand_total: number;
    payment_status: string;
    order_status: string;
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
      to_status: string;
      note: string;
      created_at: string;
    }>;
    payment?: {
      rejection_reason?: string;
    } | null;
  };
  allowCancelStatuses: string[];
  whatsappUrl: string;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [cancelling, setCancelling] = useState(false);

  const currentIdx = TRACKING_STEPS.findIndex((s) => s.key === order.order_status);
  const canCancel = allowCancelStatuses.includes(order.order_status);
  const needsPaymentUpload =
    order.order_status === 'awaiting_payment' ||
    order.order_status === 'payment_rejected';

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${order.order_number}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'cancel',
          reason: 'Dibatalkan oleh pelanggan melalui halaman tracking',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast('Gagal Membatalkan', json.error || 'Tidak dapat membatalkan pesanan', 'error');
      } else {
        showToast('Pesanan Dibatalkan');
        router.refresh();
      }
    } catch {
      showToast('Kesalahan', 'Gagal terhubung ke server', 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
            ORDER TRACKING
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#4A2615] sm:text-4xl">
            <span className="font-mono-code">{order.order_number}</span>
          </h1>
          <p className="mt-1 text-sm text-[#24201D]/70">
            Dibuat pada {formatDateTimeID(order.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {needsPaymentUpload && (
            <Link
              href={`/orders/${order.order_number}/pay`}
              className="inline-flex items-center gap-2 rounded-full bg-[#E97826] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FFFFFF] hover:bg-[#4A2615]"
            >
              <Upload className="h-3.5 w-3.5" />
              {order.order_status === 'payment_rejected'
                ? 'Unggah Ulang Bukti'
                : 'Bayar via QRIS'}
            </Link>
          )}
          <a
            href={`${whatsappUrl}?text=${encodeURIComponent(`Halo ChickBites, saya ingin menanyakan pesanan ${order.order_number}`)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[#4A2615]/20 bg-[#FFFFFF] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#4A2615] hover:border-[#E97826]"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#E97826]" />
            Contact ChickBites
          </a>
        </div>
      </div>

      {/* Special Alerts */}
      {order.order_status === 'payment_rejected' && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          <strong>Bukti Pembayaran Ditolak:</strong>{' '}
          {order.payment?.rejection_reason || 'Silakan unggah ulang bukti transfer yang valid.'}
        </div>
      )}

      {order.order_status === 'cancelled' && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          <XCircle className="h-5 w-5 shrink-0" />
          <div>
            <strong>Pesanan Dibatalkan:</strong> {order.cancellation_reason || 'Cancelled'}
          </div>
        </div>
      )}

      {/* Visual Stepper */}
      {order.order_status !== 'cancelled' && (
        <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#4A2615]">
            Status Pesanan
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {TRACKING_STEPS.map((step, idx) => {
              const reached =
                currentIdx >= idx ||
                (order.order_status === 'payment_rejected' && idx === 0);
              const isCurrent = step.key === order.order_status;
              return (
                <div
                  key={step.key}
                  className={`rounded-2xl border p-3.5 transition ${
                    isCurrent
                      ? 'border-[#E97826] bg-[#FFF8EB]'
                      : reached
                        ? 'border-emerald-200 bg-emerald-50/60'
                        : 'border-[#4A2615]/10 bg-[#FFFFFF]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {reached ? (
                      <CheckCircle2
                        className={`h-4 w-4 ${isCurrent ? 'text-[#E97826]' : 'text-emerald-600'}`}
                      />
                    ) : (
                      <Circle className="h-4 w-4 text-[#4A2615]/25" />
                    )}
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#4A2615]/60">
                      Step {idx + 1}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-bold text-[#4A2615]">{step.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Details & Timeline */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-5">
          <h2 className="font-display text-xl font-bold text-[#4A2615]">
            Rincian Produk
          </h2>
          <div className="divide-y divide-[#4A2615]/10">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between py-3 text-sm">
                <div>
                  <p className="font-semibold text-[#4A2615]">
                    {item.product_name} × {item.quantity}
                  </p>
                  <p className="text-xs text-[#24201D]/65">{item.variant_name}</p>
                </div>
                <span className="font-bold text-[#4A2615]">
                  {formatExactIDR(item.subtotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 border-t border-[#4A2615]/10 pt-4 text-sm">
            <div className="flex justify-between text-[#24201D]/70">
              <span>Subtotal</span>
              <span>{formatExactIDR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#24201D]/70">
              <span>Delivery Fee ({order.fulfillment_type})</span>
              <span>{formatExactIDR(order.delivery_fee)}</span>
            </div>
            {order.discount_amount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Diskon</span>
                <span>-{formatExactIDR(order.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 font-display text-xl font-bold text-[#4A2615]">
              <span>Grand Total</span>
              <span className="text-[#E97826]">{formatExactIDR(order.grand_total)}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFF8EB] p-4 text-xs space-y-1 text-[#4A2615]">
            <p>
              <strong>Payment Status:</strong> {formatPaymentStatusLabel(order.payment_status)}
            </p>
            <p>
              <strong>Order Status:</strong> {formatOrderStatusLabel(order.order_status)}
            </p>
            {order.delivery_address && (
              <p>
                <strong>Alamat:</strong> {order.delivery_address}
              </p>
            )}
          </div>

          {canCancel && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancel}
              className="rounded-full border border-red-300 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              {cancelling ? 'Membatalkan...' : 'Batalkan Pesanan'}
            </button>
          )}
        </div>

        <div className="lg:col-span-5 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4 h-fit">
          <h2 className="font-display text-xl font-bold text-[#4A2615]">
            Riwayat Aktivitas Pesanan
          </h2>
          <div className="space-y-4">
            {order.history.map((h) => (
              <div key={h.id} className="flex gap-3 border-l-2 border-[#E97826]/40 pl-4">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E97826]" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#4A2615]">
                    {formatOrderStatusLabel(h.to_status)}
                  </p>
                  {h.note && <p className="mt-0.5 text-xs text-[#24201D]/80">{h.note}</p>}
                  <p className="mt-1 text-[11px] text-[#24201D]/55">
                    {formatDateTimeID(h.created_at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
