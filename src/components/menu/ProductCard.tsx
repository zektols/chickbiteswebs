'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, ArrowUpRight } from 'lucide-react';
import type { Product } from '@/lib/types/commerce';
import { useCart } from '@/components/providers/CartProvider';
import { formatCurrencyIDR, formatExactIDR } from '@/lib/utils/format';

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const variants = useMemo(() => product.variants ?? [], [product.variants]);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    variants[0]?.id ?? null
  );
  const [qty, setQty] = useState(1);

  const selectedVariant = useMemo(
    () => variants.find((v) => v.id === selectedVariantId) ?? null,
    [variants, selectedVariantId]
  );

  const baseEffective =
    product.discount_price && product.discount_price > 0
      ? product.discount_price
      : product.price;

  const finalPrice =
    baseEffective > 0
      ? Math.max(0, baseEffective + (selectedVariant?.price_adjustment ?? 0))
      : 0;

  const availableStock =
    selectedVariant?.stock_quantity ?? product.stock_quantity ?? 0;

  const outOfStock = !product.is_available || availableStock <= 0;
  const featuredImage =
    product.media?.find((m) => m.is_featured && m.media_type === 'image')?.media_url ||
    product.media?.find((m) => m.media_type === 'image')?.media_url ||
    null;

  const handleAdd = async () => {
    if (outOfStock) return;
    await addItem({
      productId: product.id,
      variantId: selectedVariant?.id ?? null,
      productName: product.name,
      productSlug: product.slug,
      variantName: selectedVariant?.name ?? 'Regular',
      unitPrice: finalPrice,
      quantity: qty,
      imageUrl: featuredImage,
      maxStock: availableStock,
    });
    setQty(1);
  };

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] shadow-xs transition hover:border-[#E97826]/60 hover:shadow-lg hover:shadow-[#4A2615]/5"
    >
      <div>
        <Link
          href={`/menu/${product.slug}`}
          className="relative block aspect-[4/3] overflow-hidden bg-[#FFF8EB]"
        >
          {featuredImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={featuredImage}
              alt={product.name}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#FFD45D]/35 via-[#FFF8EB] to-[#F2B64D]/25 p-6 text-center">
              <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#E97826]">
                {product.category?.name || 'CHICKBITES'}
              </span>
              <span className="mt-2 font-display text-2xl font-bold text-[#4A2615]">
                {product.name}
              </span>
            </div>
          )}

          <div className="absolute left-3 top-3 flex gap-2">
            {product.is_featured && (
              <span className="rounded-full bg-[#4A2615] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FFD45D]">
                Featured
              </span>
            )}
            <span
              className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                outOfStock
                  ? 'bg-red-100 text-red-700'
                  : availableStock <= (product.low_stock_threshold ?? 10)
                    ? 'bg-[#FFD45D] text-[#4A2615]'
                    : 'bg-[#FFFFFF]/90 text-[#4A2615]'
              }`}
            >
              {outOfStock ? 'Stok Habis' : `Stok: ${availableStock}`}
            </span>
          </div>
        </Link>

        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#E97826]">
                {product.category?.name || 'Menu'}
              </p>
              <Link
                href={`/menu/${product.slug}`}
                className="mt-1 inline-flex items-center gap-1 font-display text-xl font-bold text-[#4A2615] hover:text-[#E97826]"
              >
                {product.name}
                <ArrowUpRight className="h-4 w-4 opacity-50" />
              </Link>
            </div>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-[#24201D]/75 line-clamp-2">
            {product.short_description}
          </p>

          {variants.length > 0 && (
            <div className="mt-4">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#4A2615]/60">
                Varian
              </p>
              <div className="flex flex-wrap gap-1.5">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      selectedVariant?.id === v.id
                        ? 'bg-[#4A2615] text-[#FFF8EB]'
                        : 'border border-[#4A2615]/15 bg-[#FFF8EB] text-[#4A2615] hover:border-[#E97826]'
                    }`}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-[#4A2615]/10 px-5 py-4 sm:px-6 flex items-center justify-between gap-3">
        <div>
          {product.discount_price && product.discount_price > 0 && product.price > product.discount_price && (
            <p className="text-xs text-[#24201D]/45 line-through">
              {formatExactIDR(product.price)}
            </p>
          )}
          <p className="font-display text-lg font-bold text-[#4A2615]">
            {finalPrice > 0 ? formatExactIDR(finalPrice) : formatCurrencyIDR(finalPrice)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-[#4A2615]/15 bg-[#FFF8EB]">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Kurangi"
              className="p-1.5 text-[#4A2615] hover:text-[#E97826]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-6 text-center text-xs font-bold text-[#4A2615]">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(Math.max(1, availableStock), q + 1))}
              aria-label="Tambah"
              className="p-1.5 text-[#4A2615] hover:text-[#E97826]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#E97826] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FFFFFF] transition hover:bg-[#4A2615] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>
    </motion.article>
  );
}
