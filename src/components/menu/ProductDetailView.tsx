'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Star,
} from 'lucide-react';
import type { Product, ReviewItem } from '@/lib/types/commerce';
import { useCart } from '@/components/providers/CartProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { formatCurrencyIDR, formatExactIDR } from '@/lib/utils/format';
import { ProductCard } from './ProductCard';

export function ProductDetailView({
  product,
  recommendations,
  reviews,
}: {
  product: Product;
  recommendations: Product[];
  reviews: ReviewItem[];
}) {
  const { addItem } = useCart();
  const { showToast } = useToast();

  const mediaList = product.media ?? [];
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const variants = useMemo(() => product.variants ?? [], [product.variants]);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    variants[0]?.id ?? null
  );
  const [qty, setQty] = useState(1);

  // Review submission state
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);

  const selectedVariant = useMemo(
    () => variants.find((v) => v.id === selectedVariantId) ?? null,
    [variants, selectedVariantId]
  );

  const basePrice =
    product.discount_price && product.discount_price > 0
      ? product.discount_price
      : product.price;

  const finalPrice =
    basePrice > 0
      ? Math.max(0, basePrice + (selectedVariant?.price_adjustment ?? 0))
      : 0;

  const availableStock =
    selectedVariant?.stock_quantity ?? product.stock_quantity ?? 0;
  const outOfStock = !product.is_available || availableStock <= 0;
  const activeMedia = mediaList[activeMediaIdx] ?? null;

  const handleAddToCart = async () => {
    if (outOfStock) return;
    const firstImage =
      mediaList.find((m) => m.media_type === 'image')?.media_url ?? null;
    await addItem({
      productId: product.id,
      variantId: selectedVariant?.id ?? null,
      productName: product.name,
      productSlug: product.slug,
      variantName: selectedVariant?.name ?? 'Regular',
      unitPrice: finalPrice,
      quantity: qty,
      imageUrl: firstImage,
      maxStock: availableStock,
    });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          customerName: revName,
          rating: revRating,
          comment: revComment,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast('Gagal Mengirim Ulasan', json.error || 'Periksa kembali isianmu', 'error');
      } else {
        showToast(
          'Ulasan Terkirim',
          'Ulasanmu akan tampil setelah disetujui oleh admin ChickBites.'
        );
        setRevName('');
        setRevComment('');
      }
    } catch {
      showToast('Terjadi Kesalahan', 'Coba lagi beberapa saat.', 'error');
    } finally {
      setRevSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Link
        href="/menu"
        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#4A2615]/75 hover:text-[#E97826]"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Our Menu
      </Link>

      <div className="mt-8 grid gap-12 lg:grid-cols-12">
        {/* Media Gallery (Photos & Videos) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-square overflow-hidden rounded-[2rem] border border-[#4A2615]/12 bg-[#FFFFFF] flex items-center justify-center">
            {activeMedia ? (
              activeMedia.media_type === 'video' ? (
                <video
                  src={activeMedia.media_url}
                  controls
                  className="h-full w-full object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeMedia.media_url}
                  alt={activeMedia.alt_text || product.name}
                  className="h-full w-full object-cover"
                />
              )
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#FFD45D]/35 via-[#FFF8EB] to-[#F2B64D]/25 p-8 text-center">
                <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#E97826]">
                  {product.category?.name || 'CHICKBITES'}
                </span>
                <p className="mt-3 font-display text-4xl font-extrabold text-[#4A2615]">
                  {product.name}
                </p>
                <p className="mt-2 max-w-xs text-xs text-[#24201D]/65">
                  Foto & video produk dapat diunggah admin melalui Product Media / Media Library.
                </p>
              </div>
            )}
          </div>

          {mediaList.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {mediaList.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMediaIdx(idx)}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                    idx === activeMediaIdx
                      ? 'border-[#E97826]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  {m.media_type === 'video' ? (
                    <div className="flex h-full w-full items-center justify-center bg-[#4A2615] text-[10px] font-bold text-[#FFD45D]">
                      VIDEO
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.media_url}
                      alt={m.alt_text || product.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info & Purchase Box */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          <div>
            <span className="inline-block rounded-full bg-[#FFD45D]/45 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#4A2615]">
              {product.category?.name || 'Menu ChickBites'}
            </span>
            <h1 className="mt-4 font-display text-4xl font-extrabold text-[#4A2615] sm:text-5xl">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-display text-3xl font-bold text-[#E97826]">
                {finalPrice > 0 ? formatExactIDR(finalPrice) : formatCurrencyIDR(finalPrice)}
              </span>
              {product.discount_price && product.discount_price > 0 && product.price > product.discount_price && (
                <span className="text-base text-[#24201D]/45 line-through">
                  {formatExactIDR(product.price)}
                </span>
              )}
            </div>

            <p className="mt-5 text-base leading-relaxed text-[#24201D]/85">
              {product.description || product.short_description}
            </p>

            {/* Stock Info */}
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#4A2615]/15 bg-[#FFFFFF] px-4 py-1.5 text-xs font-semibold text-[#4A2615]">
              <CheckCircle2
                className={`h-4 w-4 ${outOfStock ? 'text-red-600' : 'text-emerald-600'}`}
              />
              {outOfStock
                ? 'Stok sedang habis'
                : `Tersedia (${availableStock} stok siap dipesan)`}
            </div>

            {/* Variants */}
            {variants.length > 0 && (
              <div className="mt-7">
                <p className="text-xs font-bold uppercase tracking-widest text-[#4A2615]/70">
                  Pilih Varian
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`rounded-2xl border px-4 py-2.5 text-sm font-semibold transition ${
                        selectedVariant?.id === v.id
                          ? 'border-[#4A2615] bg-[#4A2615] text-[#FFF8EB]'
                          : 'border-[#4A2615]/15 bg-[#FFFFFF] text-[#4A2615] hover:border-[#E97826]'
                      }`}
                    >
                      {v.name}
                      {v.price_adjustment !== 0 && (
                        <span className="ml-1.5 text-xs opacity-75">
                          ({v.price_adjustment > 0 ? '+' : ''}
                          {formatExactIDR(v.price_adjustment)})
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & Add to Cart */}
            <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-[#4A2615]/10 pt-6">
              <div className="inline-flex items-center rounded-full border border-[#4A2615]/20 bg-[#FFFFFF] px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Kurangi jumlah"
                  className="p-2 text-[#4A2615] hover:text-[#E97826]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-10 text-center text-sm font-bold text-[#4A2615]">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, availableStock), q + 1))}
                  aria-label="Tambah jumlah"
                  className="p-2 text-[#4A2615] hover:text-[#E97826]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAddToCart}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#E97826] px-8 py-4 text-xs font-bold uppercase tracking-widest text-[#FFFFFF] shadow-lg shadow-[#E97826]/20 transition hover:bg-[#4A2615] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ShoppingBag className="h-4 w-4" />
                {outOfStock ? 'Stok Habis' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Product Reviews + Submit Review */}
      <section className="mt-20 grid gap-10 border-t border-[#4A2615]/10 pt-14 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="font-display text-2xl font-bold text-[#4A2615]">
            Ulasan Pelanggan
          </h2>
          {reviews.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-[#4A2615]/20 bg-[#FFFFFF]/70 p-6 text-sm text-[#24201D]/70">
              Belum ada ulasan yang disetujui untuk produk ini.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl border border-[#4A2615]/10 bg-[#FFFFFF] p-5"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm text-[#4A2615]">
                      {r.customer_name}
                    </p>
                    <div className="flex items-center gap-0.5 text-[#E97826]">
                      {Array.from({ length: r.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-[#24201D]/80">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleReviewSubmit}
          className="lg:col-span-5 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4 h-fit"
        >
          <h3 className="font-display text-xl font-bold text-[#4A2615]">
            Tulis Ulasanmu
          </h3>
          <div>
            <label className="block text-xs font-semibold text-[#4A2615]">Nama</label>
            <input
              required
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              placeholder="Nama kamu"
              className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3.5 py-2.5 text-sm focus:border-[#E97826] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4A2615]">Rating</label>
            <select
              value={revRating}
              onChange={(e) => setRevRating(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3.5 py-2.5 text-sm focus:border-[#E97826] focus:outline-none"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Bintang
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4A2615]">Ulasan</label>
            <textarea
              required
              rows={3}
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Ceritakan pengalamanmu mencoba produk ini..."
              className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3.5 py-2.5 text-sm focus:border-[#E97826] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={revSubmitting}
            className="w-full rounded-full bg-[#4A2615] py-3 text-xs font-bold uppercase tracking-widest text-[#FFF8EB] hover:bg-[#E97826] disabled:opacity-50"
          >
            {revSubmitting ? 'Mengirim...' : 'Kirim Ulasan'}
          </button>
        </form>
      </section>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <section className="mt-20 border-t border-[#4A2615]/10 pt-14">
          <h2 className="font-display text-3xl font-bold text-[#4A2615]">
            Pasangan Cocok Lainnya
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recommendations.map((rec) => (
              <ProductCard key={rec.id} product={rec} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
