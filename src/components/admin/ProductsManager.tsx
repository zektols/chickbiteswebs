'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';
import { formatExactIDR } from '@/lib/utils/format';

interface CategoryOption {
  id: string;
  name: string;
}

interface AdminProductRow {
  id: string;
  name: string;
  slug: string;
  category_id: string | null;
  short_description: string;
  description: string;
  price: number;
  discount_price: number | null;
  sku: string | null;
  status: 'draft' | 'published' | 'archived';
  is_available: boolean;
  is_featured: boolean;
  seo_title: string;
  seo_description: string;
  category?: { name: string } | null;
  media?: Array<{ id: string; media_url: string; media_type: string }>;
}

export function ProductsManager({
  initialProducts,
  categories,
}: {
  initialProducts: AdminProductRow[];
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<AdminProductRow | null>(null);
  const [creating, setCreating] = useState(false);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [shortDesc, setShortDesc] = useState('');
  const [desc, setDesc] = useState('');
  const [price, setPrice] = useState('0');
  const [discountPrice, setDiscountPrice] = useState('');
  const [sku, setSku] = useState('');
  const [stockQty, setStockQty] = useState('50');
  const [mediaUrl, setMediaUrl] = useState('');
  const [busy, setBusy] = useState(false);

  const openNew = () => {
    setEditing(null);
    setCreating(true);
    setName('');
    setCategoryId(categories[0]?.id || '');
    setShortDesc('');
    setDesc('');
    setPrice('0');
    setDiscountPrice('');
    setSku('');
    setStockQty('50');
    setMediaUrl('');
  };

  const openEdit = (p: AdminProductRow) => {
    setCreating(false);
    setEditing(p);
    setName(p.name);
    setCategoryId(p.category_id || '');
    setShortDesc(p.short_description || '');
    setDesc(p.description || '');
    setPrice(String(p.price ?? 0));
    setDiscountPrice(p.discount_price ? String(p.discount_price) : '');
    setSku(p.sku || '');
    setMediaUrl('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        ...(editing ? { id: editing.id } : {}),
        name,
        category_id: categoryId || null,
        short_description: shortDesc,
        description: desc,
        price: Number(price || 0),
        discount_price: discountPrice ? Number(discountPrice) : null,
        sku: sku || null,
        ...(creating ? { stock_quantity: Number(stockQty || 0), image_url: mediaUrl || undefined } : {}),
      };

      const res = await fetch('/api/admin/products', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast('Gagal Menyimpan', json.error || 'Periksa input', 'error');
      } else {
        showToast(editing ? 'Produk Diperbarui' : 'Produk Dibuat');
        setCreating(false);
        setEditing(null);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const quickToggle = async (p: AdminProductRow, field: 'status' | 'is_available' | 'is_featured') => {
    const val =
      field === 'status'
        ? p.status === 'published'
          ? 'draft'
          : 'published'
        : !p[field];

    await fetch('/api/admin/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: p.id, [field]: val }),
    });
    router.refresh();
  };

  const duplicateProduct = async (id: string) => {
    await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'duplicate', sourceId: id }),
    });
    showToast('Produk Diduplikasi');
    router.refresh();
  };

  const deleteProduct = async (id: string) => {
    await fetch(`/api/admin/products?id=${id}`, { method: 'DELETE' });
    showToast('Produk Dihapus');
    router.refresh();
  };

  const attachMedia = async (productId: string) => {
    if (!mediaUrl.trim()) return;
    await fetch('/api/admin/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: productId,
        add_media_url: mediaUrl.trim(),
        add_media_type: mediaUrl.endsWith('.mp4') ? 'video' : 'image',
        add_media_featured: true,
      }),
    });
    setMediaUrl('');
    showToast('Media Ditambahkan ke Produk');
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
            Product Management
          </h1>
          <p className="text-xs text-[#24201D]/65">
            Atur harga, deskripsi, status publish, featured, dan media galeri produk.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-full bg-[#4A2615] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FFF8EB] hover:bg-[#E97826]"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {(creating || editing) && (
        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-[#4A2615]/15 bg-[#FFFFFF] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#4A2615]">
              {editing ? `Edit: ${editing.name}` : 'Tambah Produk Baru'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
              className="text-xs font-bold text-[#24201D]/60"
            >
              Batal
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-[#4A2615]">Nama Produk *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4A2615]">Kategori</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4A2615]">Harga (IDR)</label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4A2615]">Harga Diskon (Opsional)</label>
              <input
                type="number"
                min={0}
                value={discountPrice}
                onChange={(e) => setDiscountPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4A2615]">SKU</label>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
              />
            </div>
            {creating && (
              <div>
                <label className="block text-xs font-bold text-[#4A2615]">Stok Awal</label>
                <input
                  type="number"
                  min={0}
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4A2615]">Deskripsi Singkat</label>
            <input
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#4A2615]">Deskripsi Lengkap</label>
            <textarea
              rows={3}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-xs font-bold text-[#4A2615]">
                URL Gambar/Video Produk (dari Media Library)
              </label>
              <input
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
              />
            </div>
            {editing && (
              <button
                type="button"
                onClick={() => attachMedia(editing.id)}
                className="rounded-xl border border-[#4A2615]/20 px-4 py-2 text-xs font-bold text-[#4A2615]"
              >
                Attach Media
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-[#E97826] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FFFFFF]"
          >
            {busy ? 'Menyimpan...' : 'Simpan Produk'}
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#4A2615]/10 bg-[#FFF8EB]/60 uppercase text-[#4A2615]/70">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Available</th>
                <th className="px-4 py-3">Featured</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#4A2615]/10">
              {initialProducts.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#4A2615]">{p.name}</p>
                    <p className="font-mono-code text-[10px] text-[#24201D]/60">{p.sku || p.slug}</p>
                  </td>
                  <td className="px-4 py-3">{p.category?.name || '-'}</td>
                  <td className="px-4 py-3 font-bold">
                    {p.price > 0 ? formatExactIDR(p.price) : 'Rp 0 (Placeholder)'}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => quickToggle(p, 'status')}
                      className={`rounded-full px-2.5 py-1 font-bold uppercase ${
                        p.status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {p.status}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => quickToggle(p, 'is_available')}
                      className="underline font-semibold text-[#4A2615]"
                    >
                      {p.is_available ? 'Yes' : 'No'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => quickToggle(p, 'is_featured')}
                      className="underline font-semibold text-[#E97826]"
                    >
                      {p.is_featured ? 'Featured' : 'Standard'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="rounded-full border border-[#4A2615]/20 px-3 py-1 font-bold text-[#4A2615]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateProduct(p.id)}
                      title="Duplicate"
                      className="rounded-full border border-[#4A2615]/20 p-1.5 text-[#4A2615]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProduct(p.id)}
                      title="Delete"
                      className="rounded-full border border-red-200 p-1.5 text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
