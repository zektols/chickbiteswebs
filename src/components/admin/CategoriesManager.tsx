'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';

export function CategoriesManager({
  initialCategories,
}: {
  initialCategories: Array<{
    id: string;
    name: string;
    slug: string;
    description: string;
    sort_order: number;
    is_active: boolean;
  }>;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder] = useState('0');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description, sort_order: Number(sortOrder || 0) }),
    });
    if (res.ok) {
      setName('');
      setDescription('');
      showToast('Kategori Ditambahkan');
      router.refresh();
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/categories?id=${id}`, { method: 'DELETE' });
    showToast('Kategori Dihapus');
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
          Product Categories
        </h1>
        <p className="text-xs text-[#24201D]/65">
          Buat, urutkan, atau hapus kategori produk (Cilin, Drinks, Special Offers, dll.).
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-5 sm:grid-cols-4"
      >
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama Kategori"
          className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Deskripsi singkat"
          className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm sm:col-span-2"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#4A2615] px-4 py-2 text-xs font-bold uppercase text-[#FFF8EB] hover:bg-[#E97826]"
        >
          <Plus className="h-4 w-4" />
          Tambah
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {initialCategories.map((c) => (
          <div
            key={c.id}
            className="flex items-start justify-between rounded-2xl border border-[#4A2615]/12 bg-[#FFFFFF] p-5"
          >
            <div>
              <p className="font-display text-lg font-bold text-[#4A2615]">{c.name}</p>
              <p className="font-mono-code text-[11px] text-[#E97826]">{c.slug}</p>
              <p className="mt-1 text-xs text-[#24201D]/70">{c.description}</p>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(c.id)}
              className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
