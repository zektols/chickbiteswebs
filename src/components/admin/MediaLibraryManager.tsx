'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Trash2, Upload } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';
import { formatDateTimeID } from '@/lib/utils/format';

interface MediaRow {
  id: string;
  file_name: string;
  public_url: string;
  file_type: 'image' | 'video';
  file_size: number;
  folder: string;
  alt_text: string;
  created_at: string;
}

export function MediaLibraryManager({
  initialMedia,
}: {
  initialMedia: MediaRow[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video'>('all');
  const [folder, setFolder] = useState('products');
  const [uploading, setUploading] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialMedia.filter((m) => {
      const tOk = typeFilter === 'all' || m.file_type === typeFilter;
      const sOk =
        !q ||
        m.file_name.toLowerCase().includes(q) ||
        m.folder.toLowerCase().includes(q);
      return tOk && sOk;
    });
  }, [initialMedia, search, typeFilter]);

  const uploadFile = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await fetch('/api/admin/media', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) {
        showToast('Upload Gagal', json.error || 'Format tidak valid', 'error');
      } else {
        showToast('Media Diunggah', file.name);
        router.refresh();
      }
    } finally {
      setUploading(false);
    }
  };

  const copyUrl = async (url: string) => {
    await navigator.clipboard.writeText(url);
    showToast('URL Disalin');
  };

  const removeMedia = async (id: string) => {
    await fetch(`/api/admin/media?id=${id}`, { method: 'DELETE' });
    showToast('Media Dihapus');
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
          Media Library
        </h1>
        <p className="text-xs text-[#24201D]/65">
          Upload foto produk, banner promo, video, atau QRIS ke Supabase Storage (`public-media`).
        </p>
      </div>

      {/* Upload Dropzone */}
      <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-bold text-[#4A2615]">Folder:</label>
          <select
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-1.5 text-xs font-semibold"
          >
            <option value="products">products</option>
            <option value="banners">banners</option>
            <option value="qris">qris</option>
            <option value="general">general</option>
          </select>
        </div>

        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) uploadFile(f);
          }}
          className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#4A2615]/25 bg-[#FFF8EB] p-8 text-center hover:border-[#E97826]"
        >
          <Upload className="h-7 w-7 text-[#E97826]" />
          <p className="mt-2 text-sm font-bold text-[#4A2615]">
            {uploading ? 'Mengunggah...' : 'Drag & drop atau klik untuk upload (JPG, PNG, WEBP, MP4)'}
          </p>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.mp4"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadFile(f);
            }}
            className="sr-only"
          />
        </label>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(['all', 'image', 'video'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase ${
                typeFilter === t
                  ? 'bg-[#4A2615] text-[#FFF8EB]'
                  : 'bg-[#FFFFFF] text-[#4A2615] border border-[#4A2615]/15'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama file..."
          className="rounded-full border border-[#4A2615]/15 bg-[#FFFFFF] px-4 py-1.5 text-xs"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#4A2615]/20 bg-[#FFFFFF]/70 p-12 text-center text-sm text-[#24201D]/65">
          Belum ada aset media di library.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((m) => (
            <div
              key={m.id}
              className="overflow-hidden rounded-2xl border border-[#4A2615]/12 bg-[#FFFFFF] flex flex-col justify-between"
            >
              <div className="aspect-video bg-[#FFF8EB]">
                {m.file_type === 'video' ? (
                  <video src={m.public_url} controls className="h-full w-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.public_url}
                    alt={m.alt_text || m.file_name}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="p-3.5 space-y-2 text-xs">
                <p className="truncate font-bold text-[#4A2615]">{m.file_name}</p>
                <p className="text-[10px] text-[#24201D]/60">
                  {m.folder} • {Math.round(m.file_size / 1024)} KB • {formatDateTimeID(m.created_at)}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => copyUrl(m.public_url)}
                    className="inline-flex items-center gap-1 font-bold text-[#E97826]"
                  >
                    <Copy className="h-3 w-3" />
                    Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={() => removeMedia(m.id)}
                    className="text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
