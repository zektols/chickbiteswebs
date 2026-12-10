'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Eye, FileText, XCircle } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';
import {
  formatDateTimeID,
  formatExactIDR,
  formatPaymentStatusLabel,
} from '@/lib/utils/format';

interface PaymentRow {
  id: string;
  payment_number: string;
  amount: number;
  payment_status: string;
  verification_status: string;
  rejection_reason: string;
  internal_notes: string;
  created_at: string;
  order: {
    id: string;
    order_number: string;
    customer_name: string;
    whatsapp_number: string;
    order_status: string;
  } | null;
  proofs: Array<{
    id: string;
    storage_path: string;
    file_name: string;
    mime_type: string;
    is_latest: boolean;
    created_at: string;
  }>;
}

export function PaymentsVerifier({
  initialPayments,
}: {
  initialPayments: PaymentRow[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [selected, setSelected] = useState<PaymentRow | null>(
    initialPayments[0] ?? null
  );
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loadingProof, setLoadingProof] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const openProof = async (payment: PaymentRow) => {
    setSelected(payment);
    setInternalNotes(payment.internal_notes || '');
    setSignedUrl(null);
    const latest = payment.proofs?.find((p) => p.is_latest) ?? payment.proofs?.[0];
    if (!latest) return;

    setLoadingProof(true);
    try {
      const res = await fetch(
        `/api/admin/payments?proofPath=${encodeURIComponent(latest.storage_path)}`
      );
      const json = await res.json();
      setSignedUrl(json.signedUrl || null);
    } finally {
      setLoadingProof(false);
    }
  };

  const handleAction = async (
    action: 'approve' | 'reject' | 'request_new_proof'
  ) => {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await fetch('/api/admin/payments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: selected.id,
          action,
          reason: rejectReason,
          internalNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast('Aksi Gagal', json.error || 'Periksa input', 'error');
      } else {
        showToast(
          action === 'approve'
            ? 'Pembayaran Disetujui'
            : 'Pembayaran Ditolak / Diminta Bukti Baru'
        );
        setRejectReason('');
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const latestProof =
    selected?.proofs?.find((p) => p.is_latest) ?? selected?.proofs?.[0] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
          Payment Verification Center
        </h1>
        <p className="text-xs text-[#24201D]/65">
          Periksa bukti QRIS dari private storage dan verifikasi pembayaran secara manual.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 overflow-hidden rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF]">
          {initialPayments.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#24201D]/65">
              Belum ada transaksi pembayaran.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#4A2615]/10 bg-[#FFF8EB]/60 uppercase text-[#4A2615]/70">
                  <tr>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#4A2615]/10">
                  {initialPayments.map((p) => (
                    <tr
                      key={p.id}
                      className={`cursor-pointer transition ${
                        selected?.id === p.id ? 'bg-[#FFD45D]/20' : 'hover:bg-[#FFF8EB]/40'
                      }`}
                      onClick={() => openProof(p)}
                    >
                      <td className="px-4 py-3 font-mono-code font-bold text-[#4A2615]">
                        {p.order?.order_number || p.payment_number}
                      </td>
                      <td className="px-4 py-3">{p.order?.customer_name || '-'}</td>
                      <td className="px-4 py-3 font-bold">{formatExactIDR(p.amount)}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-[#FFF8EB] px-2.5 py-1 font-semibold text-[#4A2615]">
                          {formatPaymentStatusLabel(p.payment_status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openProof(p);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#4A2615] px-3 py-1 text-[11px] font-bold text-[#FFF8EB]"
                        >
                          <Eye className="h-3 w-3" />
                          Periksa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Verification Panel */}
        <div className="lg:col-span-5 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-5 h-fit">
          {!selected ? (
            <p className="text-sm text-[#24201D]/65">
              Pilih transaksi di sebelah kiri untuk melihat bukti pembayaran.
            </p>
          ) : (
            <>
              <div className="flex items-start justify-between border-b border-[#4A2615]/10 pb-4">
                <div>
                  <p className="font-mono-code text-lg font-bold text-[#4A2615]">
                    {selected.order?.order_number}
                  </p>
                  <p className="text-xs text-[#24201D]/70">
                    {selected.order?.customer_name} • {formatDateTimeID(selected.created_at)}
                  </p>
                </div>
                <p className="font-display text-xl font-bold text-[#E97826]">
                  {formatExactIDR(selected.amount)}
                </p>
              </div>

              <div className="rounded-2xl border border-[#4A2615]/12 bg-[#FFF8EB] p-4 min-h-[200px] flex items-center justify-center">
                {!latestProof ? (
                  <p className="text-xs text-[#24201D]/65">
                    Customer belum mengunggah bukti pembayaran.
                  </p>
                ) : loadingProof ? (
                  <p className="text-xs text-[#4A2615]">Memuat signed preview...</p>
                ) : signedUrl ? (
                  latestProof.mime_type === 'application/pdf' ? (
                    <a
                      href={signedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-[#4A2615] px-5 py-2.5 text-xs font-bold text-[#FFF8EB]"
                    >
                      <FileText className="h-4 w-4" />
                      Buka PDF ({latestProof.file_name})
                    </a>
                  ) : (
                    <a href={signedUrl} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={signedUrl}
                        alt={latestProof.file_name}
                        className="max-h-64 w-auto rounded-xl object-contain"
                      />
                    </a>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => openProof(selected)}
                    className="rounded-full bg-[#4A2615] px-4 py-2 text-xs font-bold text-[#FFF8EB]"
                  >
                    Muat Preview Bukti ({latestProof.file_name})
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <textarea
                  rows={2}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="Catatan internal verifikasi (opsional)..."
                  className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] p-3 text-xs"
                />
                <input
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Alasan penolakan / minta bukti baru (wajib jika menolak)..."
                  className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAction('approve')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 py-3 text-xs font-bold text-[#FFFFFF] hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve Payment
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAction('reject')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-red-600 py-3 text-xs font-bold text-[#FFFFFF] hover:bg-red-700 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject Payment
                  </button>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction('request_new_proof')}
                  className="w-full rounded-full border border-[#4A2615]/20 py-2.5 text-xs font-bold text-[#4A2615] hover:bg-[#FFF8EB]"
                >
                  Request New Proof
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
