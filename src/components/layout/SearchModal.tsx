'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X, ArrowUpRight } from 'lucide-react';
import type { Product } from '@/lib/types/commerce';
import { formatCurrencyIDR } from '@/lib/utils/format';

export function SearchModal({
  open,
  onClose,
  products,
}: {
  open: boolean;
  onClose: () => void;
  products: Product[];
}) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 5);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.short_description.toLowerCase().includes(q) ||
        p.category?.name.toLowerCase().includes(q)
    );
  }, [products, query]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20 sm:pt-28">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#24201D]/60 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-3xl border border-[#4A2615]/15 bg-[#FFF8EB] shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[#4A2615]/10 px-5 py-4">
              <Search className="h-5 w-5 text-[#E97826]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari rasa Cilin atau minuman favoritmu..."
                className="w-full bg-transparent text-base text-[#24201D] placeholder:text-[#24201D]/45 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pencarian"
                className="rounded-full p-1.5 text-[#4A2615]/70 hover:bg-[#4A2615]/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-3">
              {results.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#24201D]/65">
                  Menu &ldquo;{query}&rdquo; belum ditemukan. Coba kata kunci lain seperti Cilin atau Es Teh.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {results.map((item) => {
                    const effectivePrice =
                      item.discount_price && item.discount_price > 0
                        ? item.discount_price
                        : item.price;
                    return (
                      <Link
                        key={item.id}
                        href={`/menu/${item.slug}`}
                        onClick={onClose}
                        className="flex items-center justify-between rounded-2xl px-4 py-3 transition hover:bg-[#FFFFFF]"
                      >
                        <div>
                          <p className="font-semibold text-[#4A2615]">{item.name}</p>
                          <p className="text-xs text-[#24201D]/65 line-clamp-1">
                            {item.short_description}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 pl-3">
                          <span className="text-xs font-bold text-[#E97826]">
                            {formatCurrencyIDR(effectivePrice)}
                          </span>
                          <ArrowUpRight className="h-4 w-4 text-[#4A2615]/50" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
