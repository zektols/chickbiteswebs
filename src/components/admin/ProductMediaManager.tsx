'use client';

import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Film, ImagePlus, Star, Trash2 } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';

export interface ProductMediaItem {
  id: string;
  media_url: string;
  media_type: string;
  alt_text?: string | null;
  is_featured?: boolean;
  sort_order?: number;
}

type Upload = { name: string; progress: number };

/**
 * Product gallery editor: drag-drop / pick upload with real progress (XHR),
 * reorder, set featured image, edit alt text, delete.
 */
export function ProductMediaManager({
  productId,
  initialMedia,
  onChanged,
}: {
  productId: string;
  initialMedia: ProductMediaItem[];
  onChanged?: () => void;
}) {
  const { showToast } = useToast();
  const [media, setMedia] = useState<ProductMediaItem[]>(() =>
    [...initialMedia].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
  );
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadOne = (file: File) =>
    new Promise<void>((resolve) => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('productId', productId);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/admin/products/media');
      setUploads((u) => [...u, { name: file.name, progress: 0 }]);
      xhr.upload.onprogress = (e) => {
        if (!e.lengthComputable) return;
        const pct = Math.round((e.loaded / e.total) * 100);
        setUploads((u) => u.map((x) => (x.name === file.name ? { ...x, progress: pct } : x)));
      };
      xhr.onload = () => {
        setUploads((u) => u.filter((x) => x.name !== file.name));
        try {
          const json = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300 && json.media) {
            setMedia((m) => [...m, json.media]);
          } else {
            showToast('Upload Gagal', json.error || file.name, 'error');
          }
        } catch {
          showToast('Upload Gagal', file.name, 'error');
        }
        resolve();
      };
      xhr.onerror = () => {
        setUploads((u) => u.filter((x) => x.name !== file.name));
        showToast('Upload Gagal', 'Koneksi terputus', 'error');
        resolve();
      };
      xhr.send(fd);
    });

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    for (const f of Array.from(files)) await uploadOne(f);
    onChanged?.();
  };

  const patch = (payload: Record<string, unknown>) =>
    fetch('/api/admin/products/media', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, ...payload }),
    });

  const move = async (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= media.length) return;
    const next = [...media];
    [next[idx], next[j]] = [next[j], next[idx]];
    setMedia(next);
    await patch({ order: next.map((m) => m.id) });
    onChanged?.();
  };

  const feature = async (id: string) => {
    setMedia((m) => m.map((x) => ({ ...x, is_featured: x.id === id })));
    await patch({ featuredId: id });
    showToast('Gambar Utama Diperbarui');
    onChanged?.();
  };

  const saveAlt = async (id: string, altText: string) => {
    await patch({ mediaId: id, altText });
  };

  const remove = async (id: string) => {
    if (!window.confirm('Hapus media ini dari galeri produk?')) return;
    const res = await fetch(`/api/admin/products/media?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      setMedia((m) => m.filter((x) => x.id !== id));
      showToast('Media Dihapus');
      onChanged?.();
    } else {
      showToast('Gagal Menghapus', undefined, 'error');
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-xs font-bold text-[#4A2615]">Galeri Produk (gambar & video)</p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed px-4 py-6 text-center text-xs transition ${
          dragOver ? 'border-[#E97826] bg-[#FFD45D]/20' : 'border-[#4A2615]/20 bg-[#FFF8EB]'
        }`}
      >
        <ImagePlus className="h-5 w-5 text-[#E97826]" />
        <span className="font-semibold text-[#4A2615]">Tarik & lepas file, atau klik untuk memilih</span>
        <span className="text-[#24201D]/55">JPG, PNG, WEBP (maks 8MB) · MP4 (maks 25MB)</span>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,video/mp4"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {uploads.map((u) => (
        <div key={u.name} className="text-xs">
          <div className="flex justify-between">
            <span className="truncate">{u.name}</span>
            <span className="font-mono-code">{u.progress}%</span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-[#FFF8EB]">
            <div className="h-1.5 rounded-full bg-[#E97826] transition-[width]" style={{ width: `${u.progress}%` }} />
          </div>
        </div>
      ))}

      {media.length === 0 ? (
        <p className="text-xs text-[#24201D]/55">Belum ada media untuk produk ini.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {media.map((m, idx) => (
            <li key={m.id} className="overflow-hidden rounded-2xl border border-[#4A2615]/12 bg-[#FFFFFF]">
              <div className="relative aspect-square bg-[#FFF8EB]">
                {m.media_type === 'video' ? (
                  <video src={m.media_url} className="h-full w-full object-cover" muted playsInline />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.media_url} alt={m.alt_text || ''} className="h-full w-full object-cover" />
                )}
                {m.media_type === 'video' && (
                  <Film className="absolute left-2 top-2 h-4 w-4 text-[#FFFFFF] drop-shadow" />
                )}
                {m.is_featured && (
                  <span className="absolute right-2 top-2 rounded-full bg-[#E97826] px-2 py-0.5 text-[10px] font-bold text-[#FFFFFF]">
                    Utama
                  </span>
                )}
              </div>
              <div className="space-y-2 p-2">
                <input
                  defaultValue={m.alt_text || ''}
                  onBlur={(e) => saveAlt(m.id, e.target.value)}
                  placeholder="Alt text"
                  aria-label="Alt text"
                  className="w-full rounded-lg border border-[#4A2615]/12 bg-[#FFF8EB] px-2 py-1 text-[11px]"
                />
                <div className="flex items-center justify-between gap-1">
                  <div className="flex gap-1">
                    <button type="button" aria-label="Geser ke kiri" disabled={idx === 0} onClick={() => move(idx, -1)} className="rounded-md p-1 text-[#4A2615] hover:bg-[#FFF8EB] disabled:opacity-30">
                      <ArrowUp className="h-3.5 w-3.5 -rotate-90" />
                    </button>
                    <button type="button" aria-label="Geser ke kanan" disabled={idx === media.length - 1} onClick={() => move(idx, 1)} className="rounded-md p-1 text-[#4A2615] hover:bg-[#FFF8EB] disabled:opacity-30">
                      <ArrowDown className="h-3.5 w-3.5 -rotate-90" />
                    </button>
                  </div>
                  <div className="flex gap-1">
                    {m.media_type === 'image' && !m.is_featured && (
                      <button type="button" aria-label="Jadikan gambar utama" onClick={() => feature(m.id)} className="rounded-md p-1 text-[#F2B64D] hover:bg-[#FFF8EB]">
                        <Star className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button type="button" aria-label="Hapus media" onClick={() => remove(m.id)} className="rounded-md p-1 text-red-600 hover:bg-red-50">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
