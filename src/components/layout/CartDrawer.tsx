'use client';

import React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from 'lucide-react';
import { useCart } from '@/components/providers/CartProvider';
import { formatCurrencyIDR, formatExactIDR } from '@/lib/utils/format';

export function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    subtotal,
  } = useCart();

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-[#24201D]/55 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#FFF8EB] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#4A2615]/10 px-6 py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#E97826]" />
                <h2 className="font-display text-xl font-bold text-[#4A2615]">
                  Your Crunch Cart
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Tutup keranjang"
                className="rounded-full p-2 text-[#4A2615]/70 hover:bg-[#4A2615]/10 hover:text-[#4A2615]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#FFD45D]/35 text-[#4A2615]">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <p className="font-display text-lg font-bold text-[#4A2615]">
                    Keranjangmu Masih Kosong
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-[#24201D]/70">
                    Pilih varian Cilin favoritmu atau Es Teh segar untuk mulai pesan.
                  </p>
                  <Link
                    href="/menu"
                    onClick={closeDrawer}
                    className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#4A2615] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#FFF8EB] hover:bg-[#E97826]"
                  >
                    Explore Our Menu
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.key}
                      className="flex gap-4 rounded-2xl border border-[#4A2615]/10 bg-[#FFFFFF] p-4 shadow-xs"
                    >
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#FFF8EB] border border-[#4A2615]/10 flex items-center justify-center">
                        {item.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.imageUrl}
                            alt={item.productName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="font-display text-xs font-bold text-[#4A2615]/50">
                            CILIN
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/menu/${item.productSlug}`}
                              onClick={closeDrawer}
                              className="font-semibold text-sm text-[#4A2615] hover:text-[#E97826] line-clamp-1"
                            >
                              {item.productName}
                            </Link>
                            <p className="text-xs text-[#24201D]/65">
                              Varian: {item.variantName}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            aria-label="Hapus item"
                            className="rounded-lg p-1 text-[#24201D]/45 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-full border border-[#4A2615]/15 bg-[#FFF8EB]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.key, item.quantity - 1)}
                              aria-label="Kurangi jumlah"
                              className="p-1.5 text-[#4A2615] hover:text-[#E97826]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-7 text-center text-xs font-bold text-[#4A2615]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.key, item.quantity + 1)}
                              aria-label="Tambah jumlah"
                              className="p-1.5 text-[#4A2615] hover:text-[#E97826]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <span className="text-sm font-bold text-[#4A2615]">
                            {item.unitPrice > 0
                              ? formatExactIDR(item.unitPrice * item.quantity)
                              : formatCurrencyIDR(item.unitPrice)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-[#4A2615]/10 bg-[#FFFFFF] px-6 py-5 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#24201D]/70">Subtotal</span>
                  <span className="font-display text-xl font-bold text-[#4A2615]">
                    {subtotal > 0 ? formatExactIDR(subtotal) : 'Dihitung Saat Checkout'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="rounded-full border border-[#4A2615]/20 px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#4A2615] hover:bg-[#FFF8EB]"
                  >
                    Continue Shopping
                  </button>
                  <Link
                    href="/checkout"
                    onClick={closeDrawer}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#E97826] px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#FFFFFF] hover:bg-[#4A2615]"
                  >
                    Checkout
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
