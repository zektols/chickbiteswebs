'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';
import {
  formatDateTimeID,
  formatExactIDR,
  formatOrderStatusLabel,
  formatPaymentStatusLabel,
} from '@/lib/utils/format';
import type { QrisSettings } from '@/lib/types/commerce';

interface OrderPaymentDetail {
  id: string;
  order_number: string;
  customer_name: string;
  grand_total: number;
  payment_status: string;
  order_status: string;
  expires_at: string;
  payment?: {
    id: string;
    payment_number: string;
    verification_status: string;
    rejection_reason: string;
  } | null;
  proofs?: Array<{
    id: string;
    file_name: string;
    mime_type: string;
    created_at: string;
    is_latest: boolean;
  }>;
}

export function QrisPaymentView({
  order,
  qris,
}: {
  order: OrderPaymentDetail;
  qris: QrisSettings;
}) {
  const { showToast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(order.payment_status);
  const [orderStatus, setOrderStatus] = useState(order.order_status);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      if (order.expires_at && paymentStatus === 'awaiting_payment') {
        setIsExpired(new Date(order.expires_at).getTime() < Date.now());
      } else {
        setIsExpired(false);
      }
    });
  }, [order.expires_at, paymentStatus]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    setUploadProgress(25);
    try {
      const formData = new FormData();
      formData.append('orderNumber', order.order_number);
      formData.append('file', selectedFile);

      setUploadProgress(65);
      const res = await fetch('/api/payments/proof', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        showToast('Upload Gagal', json.error || 'Periksa format & ukuran file', 'error');
        setUploadProgress(0);
        return;
      }

      setUploadProgress(100);
      setPaymentStatus(json.paymentStatus);
      setOrderStatus(json.orderStatus);
      showToast(
        'Bukti Pembayaran Terkirim',
        'Status berubah menjadi Under Verification. Admin ChickBites akan memverifikasi pembayaranmu.'
      );
    } catch {
      showToast('Kesalahan Upload', 'Coba lagi beberapa saat.', 'error');
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
            QRIS PAYMENT & VERIFICATION
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#4A2615] sm:text-4xl">
            Order <span className="font-mono-code">{order.order_number}</span>
          </h1>
        </div>

        <Link
          href={`/account/orders/${order.order_number}`}
          className="rounded-full border border-[#4A2615]/20 bg-[#FFFFFF] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#4A2615] hover:border-[#E97826]"
        >
          Lacak Pesanan →
        </Link>
      </div>

      {/* Status Banner */}
      <div className="mt-6 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {paymentStatus === 'paid' ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          ) : paymentStatus === 'rejected' ? (
            <AlertTriangle className="h-6 w-6 text-red-600" />
          ) : (
            <Clock className="h-6 w-6 text-[#E97826]" />
          )}
          <div>
            <p className="text-sm font-bold text-[#4A2615]">
              Payment Status: {formatPaymentStatusLabel(paymentStatus)} • Order:{' '}
              {formatOrderStatusLabel(orderStatus)}
            </p>
            <p className="text-xs text-[#24201D]/70">
              Batas pembayaran: {formatDateTimeID(order.expires_at)}
              {isExpired ? ' (Sudah melewati batas waktu)' : ''}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wider text-[#24201D]/60">
            Exact Order Amount
          </p>
          <p className="font-display text-2xl font-extrabold text-[#E97826]">
            {formatExactIDR(order.grand_total)}
          </p>
        </div>
      </div>

      {paymentStatus === 'rejected' && order.payment?.rejection_reason && (
        <div className="mt-4 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          <strong>Pembayaran Ditolak oleh Admin:</strong> {order.payment.rejection_reason}. Silakan unggah ulang bukti pembayaran yang benar di bawah ini.
        </div>
      )}

      {paymentStatus === 'under_verification' && (
        <div className="mt-4 rounded-2xl border border-[#F2B64D] bg-[#FFD45D]/25 p-4 text-sm text-[#4A2615]">
          <strong>Bukti Pembayaran Sedang Diverifikasi:</strong> Terima kasih! Tim ChickBites sedang memeriksa bukti transaksimu secara manual.
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Official QRIS Display */}
        <div className="lg:col-span-6 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[#4A2615]">
              Official QRIS
            </h2>
            <span className="rounded-full bg-[#FFF8EB] px-3 py-1 text-xs font-bold text-[#4A2615]">
              {qris.merchant_name || 'CHICKBITES'}
            </span>
          </div>

          <div className="flex min-h-[280px] items-center justify-center overflow-hidden rounded-2xl border border-[#4A2615]/15 bg-[#FFF8EB] p-4">
            {qris.is_active && qris.qris_image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qris.qris_image_url}
                alt={`QRIS ${qris.merchant_name}`}
                className="max-h-80 w-auto object-contain rounded-xl"
              />
            ) : (
              <div className="max-w-xs text-center space-y-2 py-8">
                <AlertTriangle className="mx-auto h-8 w-8 text-[#E97826]" />
                <p className="font-semibold text-sm text-[#4A2615]">
                  Gambar QRIS Belum Diunggah Admin
                </p>
                <p className="text-xs text-[#24201D]/70">
                  Admin ChickBites perlu mengunggah gambar QRIS resmi dan mengaktifkannya di menu{' '}
                  <code className="font-mono-code">/admin/settings</code>.
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#FFF8EB] p-4 text-xs leading-relaxed text-[#4A2615]/85 whitespace-pre-line">
            {(qris.instructions || '').replace(/\\n/g, '\n')}
          </div>
        </div>

        {/* Upload Payment Proof */}
        <form
          onSubmit={handleUpload}
          className="lg:col-span-6 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 sm:p-8 space-y-5 h-fit"
        >
          <h2 className="font-display text-2xl font-bold text-[#4A2615]">
            Unggah Bukti Pembayaran
          </h2>
          <p className="text-xs text-[#24201D]/70">
            Format didukung: JPG, JPEG, PNG, WEBP, atau PDF (maks. 5MB). File disimpan di private storage dan hanya bisa diakses oleh admin berwenang.
          </p>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#4A2615]/25 bg-[#FFF8EB] p-6 text-center transition hover:border-[#E97826]">
            <Upload className="h-7 w-7 text-[#E97826]" />
            <span className="mt-2 text-sm font-semibold text-[#4A2615]">
              {selectedFile ? 'Ganti File Bukti Pembayaran' : 'Pilih atau Drop File Bukti Bayar'}
            </span>
            <span className="mt-1 text-xs text-[#24201D]/60">
              {selectedFile ? selectedFile.name : 'Klik untuk memilih file'}
            </span>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          {selectedFile && (
            <div className="rounded-2xl border border-[#4A2615]/10 bg-[#FFF8EB]/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#4A2615] truncate">
                  {selectedFile.name}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl(null);
                    setUploadProgress(0);
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#E97826]"
                >
                  <RefreshCw className="h-3 w-3" />
                  Ganti
                </button>
              </div>

              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Preview bukti bayar"
                  className="max-h-56 w-full rounded-xl object-contain bg-[#FFFFFF]"
                />
              ) : (
                <div className="flex items-center gap-2 rounded-xl bg-[#FFFFFF] p-3 text-xs text-[#4A2615]">
                  <FileText className="h-4 w-4 text-[#E97826]" />
                  Dokumen PDF siap diunggah
                </div>
              )}

              {uploadProgress > 0 && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#4A2615]/10">
                  <div
                    className="h-full bg-[#E97826] transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={!selectedFile || uploading || paymentStatus === 'paid'}
            className="w-full rounded-full bg-[#4A2615] py-4 text-xs font-bold uppercase tracking-widest text-[#FFF8EB] transition hover:bg-[#E97826] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {uploading
              ? 'Mengunggah...'
              : paymentStatus === 'paid'
                ? 'Pembayaran Sudah Lunas'
                : 'Kirim Bukti Pembayaran'}
          </button>
        </form>
      </div>
    </section>
  );
}
