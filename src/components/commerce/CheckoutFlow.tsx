'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, MapPin, ShoppingBag, Store, Truck } from 'lucide-react';
import { useCart } from '@/components/providers/CartProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { formatExactIDR } from '@/lib/utils/format';

export function CheckoutFlow({
  initialUser,
  configured,
}: {
  initialUser: {
    fullName: string;
    email: string;
    whatsappNumber: string;
    defaultAddress?: string;
  } | null;
  configured: boolean;
}) {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(initialUser?.fullName || '');
  const [whatsappNumber, setWhatsappNumber] = useState(initialUser?.whatsappNumber || '');
  const [email, setEmail] = useState(initialUser?.email || '');
  const [fulfillmentType, setFulfillmentType] = useState<'pickup' | 'delivery'>('pickup');
  const [deliveryAddress, setDeliveryAddress] = useState(initialUser?.defaultAddress || '');
  const [orderNotes, setOrderNotes] = useState('');
  const [discountCode, setDiscountCode] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const deliveryFee = fulfillmentType === 'delivery' ? 5000 : 0;
  const grandTotal = subtotal + deliveryFee;

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#FFD45D]/40 text-[#4A2615]">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#4A2615]">
          Keranjang Belanja Kosong
        </h1>
        <p className="mt-2 text-sm text-[#24201D]/70">
          Tambahkan Cilin atau Es Teh dari menu sebelum melakukan checkout.
        </p>
        <Link
          href="/menu"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#4A2615] px-7 py-3.5 text-xs font-bold uppercase tracking-widest text-[#FFF8EB] hover:bg-[#E97826]"
        >
          Lihat Menu
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    );
  }

  const handleSubmitOrder = async () => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: fullName,
          whatsappNumber,
          email,
          fulfillmentType,
          deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress : '',
          orderNotes,
          discountCode,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast('Checkout Gagal', json.error || 'Periksa kembali data pesananmu.', 'error');
        setConfirmOpen(false);
        return;
      }

      await clearCart();
      showToast('Pesanan Berhasil Dibuat', `Order ID: ${json.orderNumber}`);
      router.push(`/orders/${json.orderNumber}/pay`);
    } catch {
      showToast('Kesalahan Jaringan', 'Gagal terhubung ke server.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
        CHICKBITES CHECKOUT
      </p>
      <h1 className="mt-2 font-display text-4xl font-extrabold text-[#4A2615] sm:text-5xl">
        Complete Your Order.
      </h1>

      {!configured && (
        <div className="mt-6 rounded-2xl border border-amber-400 bg-amber-50 px-5 py-3.5 text-xs font-medium text-amber-900">
          Supabase belum terhubung di <code className="font-mono-code">.env.local</code>. Pembuatan pesanan nyata membutuhkan koneksi database Supabase dan harga produk &gt; Rp 0.
        </div>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        {/* Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setConfirmOpen(true);
          }}
          className="lg:col-span-7 space-y-6 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 sm:p-8"
        >
          <h2 className="font-display text-2xl font-bold text-[#4A2615]">
            Informasi Pemesan
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4A2615]">
                Nama Lengkap *
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Nadia Putri"
                className="mt-1.5 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-3 text-sm focus:border-[#E97826] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4A2615]">
                Nomor WhatsApp *
              </label>
              <input
                required
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="mt-1.5 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-3 text-sm focus:border-[#E97826] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4A2615]">
                Alamat Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="mt-1.5 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-3 text-sm focus:border-[#E97826] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4A2615]">
              Metode Pengambilan / Pengiriman *
            </label>
            <div className="mt-2.5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFulfillmentType('pickup')}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  fulfillmentType === 'pickup'
                    ? 'border-[#4A2615] bg-[#4A2615] text-[#FFF8EB]'
                    : 'border-[#4A2615]/15 bg-[#FFF8EB] text-[#4A2615]'
                }`}
              >
                <Store className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-sm font-bold">Pickup</p>
                  <p className="text-[11px] opacity-75">Ambil di area Tel-U</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFulfillmentType('delivery')}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  fulfillmentType === 'delivery'
                    ? 'border-[#4A2615] bg-[#4A2615] text-[#FFF8EB]'
                    : 'border-[#4A2615]/15 bg-[#FFF8EB] text-[#4A2615]'
                }`}
              >
                <Truck className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-sm font-bold">Delivery</p>
                  <p className="text-[11px] opacity-75">+ Rp 5.000 ongkir</p>
                </div>
              </button>
            </div>
          </div>

          {fulfillmentType === 'delivery' && (
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4A2615]">
                <MapPin className="h-3.5 w-3.5 text-[#E97826]" />
                Alamat Pengiriman Lengkap *
              </label>
              <textarea
                required
                rows={3}
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Nama gedung/kos, jalan, patokan sekitar Telkom University..."
                className="mt-1.5 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-3 text-sm focus:border-[#E97826] focus:outline-none"
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4A2615]">
                Kode Diskon (Opsional)
              </label>
              <input
                value={discountCode}
                onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                placeholder="KODE PROMO"
                className="mt-1.5 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-3 font-mono-code text-sm uppercase focus:border-[#E97826] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4A2615]">
                Catatan Tambahan
              </label>
              <input
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Level bumbu, jam ambil, dll."
                className="mt-1.5 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-3 text-sm focus:border-[#E97826] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-[#E97826] py-4 text-xs font-bold uppercase tracking-widest text-[#FFFFFF] shadow-lg shadow-[#E97826]/20 transition hover:bg-[#4A2615]"
          >
            Review & Konfirmasi Pesanan
          </button>
        </form>

        {/* Order Summary */}
        <aside className="lg:col-span-5 h-fit rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-2xl font-bold text-[#4A2615]">
            Ringkasan Pesanan
          </h2>

          <div className="divide-y divide-[#4A2615]/10">
            {items.map((item) => (
              <div key={item.key} className="flex items-start justify-between gap-3 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-[#4A2615]">
                    {item.productName} × {item.quantity}
                  </p>
                  <p className="text-xs text-[#24201D]/65">Varian: {item.variantName}</p>
                </div>
                <span className="text-sm font-bold text-[#4A2615]">
                  {formatExactIDR(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-[#4A2615]/10 pt-4 text-sm">
            <div className="flex justify-between text-[#24201D]/75">
              <span>Subtotal</span>
              <span>{formatExactIDR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#24201D]/75">
              <span>Delivery Fee</span>
              <span>{formatExactIDR(deliveryFee)}</span>
            </div>
            <div className="flex justify-between border-t border-[#4A2615]/10 pt-3 font-display text-xl font-bold text-[#4A2615]">
              <span>Grand Total</span>
              <span className="text-[#E97826]">{formatExactIDR(grandTotal)}</span>
            </div>
          </div>

          <p className="rounded-2xl bg-[#FFF8EB] p-4 text-xs leading-relaxed text-[#4A2615]/80">
            Metode pembayaran menggunakan <strong>QRIS</strong> dengan verifikasi manual oleh admin ChickBites setelah kamu mengunggah bukti transfer.
          </p>
        </aside>
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#24201D]/60 px-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#4A2615]/15 bg-[#FFF8EB] p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center gap-2 text-[#E97826]">
              <CheckCircle2 className="h-6 w-6" />
              <h3 className="font-display text-2xl font-bold text-[#4A2615]">
                Konfirmasi Pesanan
              </h3>
            </div>
            <p className="mt-3 text-sm text-[#24201D]/80">
              Pastikan data pemesan dan rincian menu sudah benar. Harga final dan diskon akan divalidasi oleh server sebelum kode pembayaran QRIS diterbitkan.
            </p>
            <div className="mt-5 rounded-2xl bg-[#FFFFFF] p-4 text-xs space-y-1.5 border border-[#4A2615]/10">
              <p>
                <strong>Nama:</strong> {fullName}
              </p>
              <p>
                <strong>WhatsApp:</strong> {whatsappNumber}
              </p>
              <p>
                <strong>Metode:</strong> {fulfillmentType.toUpperCase()}
              </p>
              <p>
                <strong>Estimasi Total:</strong> {formatExactIDR(grandTotal)}
              </p>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                className="flex-1 rounded-full border border-[#4A2615]/20 py-3 text-xs font-bold uppercase tracking-wider text-[#4A2615]"
              >
                Periksa Lagi
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitOrder}
                className="flex-1 rounded-full bg-[#4A2615] py-3 text-xs font-bold uppercase tracking-wider text-[#FFF8EB] hover:bg-[#E97826] disabled:opacity-50"
              >
                {submitting ? 'Memproses...' : 'Buat Pesanan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
