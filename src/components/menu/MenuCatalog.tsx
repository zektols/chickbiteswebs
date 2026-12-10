'use client';

import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import type { Product, ProductCategory } from '@/lib/types/commerce';
import { ProductCard } from './ProductCard';

export function MenuCatalog({
  categories,
  products,
  configured,
}: {
  categories: ProductCategory[];
  products: Product[];
  configured: boolean;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'name'>('featured');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const catMatch =
        selectedCategory === 'all' || p.category?.slug === selectedCategory;
      const searchMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.short_description.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });

    const getEffectivePrice = (p: Product) =>
      p.discount_price && p.discount_price > 0 ? p.discount_price : p.price;

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return getEffectivePrice(a) - getEffectivePrice(b);
      if (sortBy === 'price_desc') return getEffectivePrice(b) - getEffectivePrice(a);
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return Number(b.is_featured) - Number(a.is_featured);
    });
  }, [products, selectedCategory, searchQuery, sortBy]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
          CHICKBITES CATALOG
        </p>
        <h1 className="mt-3 font-display text-5xl font-extrabold tracking-tight text-[#4A2615] sm:text-6xl">
          THE MENU.
        </h1>
        <p className="mt-3 text-lg text-[#24201D]/75">
          Find your favorite flavor. Enjoy every bite.
        </p>
      </div>

      {!configured && (
        <div className="mt-6 rounded-2xl border border-[#F2B64D] bg-[#FFD45D]/20 px-5 py-3 text-xs font-medium text-[#4A2615]">
          Mode Preview Katalog: Harga masih berupa placeholder (<span className="font-bold">Harga Segera Hadir</span>) hingga database Supabase & harga produk diatur melalui Admin Dashboard.
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="mt-10 flex flex-col gap-4 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              selectedCategory === 'all'
                ? 'bg-[#4A2615] text-[#FFF8EB]'
                : 'bg-[#FFF8EB] text-[#4A2615] hover:bg-[#FFD45D]/40'
            }`}
          >
            All Menu
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                selectedCategory === cat.slug
                  ? 'bg-[#4A2615] text-[#FFF8EB]'
                  : 'bg-[#FFF8EB] text-[#4A2615] hover:bg-[#FFD45D]/40'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A2615]/50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari rasa..."
              className="w-full rounded-full border border-[#4A2615]/15 bg-[#FFF8EB] py-2 pl-10 pr-4 text-sm text-[#24201D] focus:border-[#E97826] focus:outline-none sm:w-56"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#4A2615]/60" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Urutkan produk"
              className="rounded-full border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-2 text-xs font-semibold text-[#4A2615] focus:border-[#E97826] focus:outline-none"
            >
              <option value="featured">Unggulan</option>
              <option value="name">Nama (A-Z)</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
            </select>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-dashed border-[#4A2615]/20 bg-[#FFFFFF]/70 py-16 text-center">
          <p className="font-display text-2xl font-bold text-[#4A2615]">
            Produk Tidak Ditemukan
          </p>
          <p className="mt-2 text-sm text-[#24201D]/70">
            Coba reset filter kategori atau kata kunci pencarianmu.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
