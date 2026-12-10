'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Star, Trash2 } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';

export function ReviewsManager({
  reviews,
}: {
  reviews: Array<{
    id: string;
    customer_name: string;
    rating: number;
    comment: string;
    status: 'pending' | 'approved' | 'hidden';
    is_featured: boolean;
    created_at: string;
  }>;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const updateReview = async (id: string, status: string, is_featured: boolean) => {
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: 'review', id, status, is_featured }),
    });
    showToast('Status Ulasan Diperbarui');
    router.refresh();
  };

  const deleteReview = async (id: string) => {
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: 'review', id, deleteReview: true }),
    });
    showToast('Ulasan Dihapus');
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
          Customer Reviews Moderation
        </h1>
        <p className="text-xs text-[#24201D]/65">
          Ulasan baru berstatus Pending dan tidak akan tampil di website sebelum disetujui admin.
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#4A2615]/20 bg-[#FFFFFF] p-12 text-center text-sm text-[#24201D]/65">
          Belum ada ulasan dari pelanggan.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#4A2615]/12 bg-[#FFFFFF] p-5"
            >
              <div className="max-w-xl space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-[#4A2615]">{r.customer_name}</span>
                  <span className="inline-flex items-center gap-0.5 text-xs text-[#E97826]">
                    {r.rating} <Star className="h-3 w-3 fill-current" />
                  </span>
                  <span className="rounded-full bg-[#FFF8EB] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#4A2615]">
                    {r.status}
                  </span>
                </div>
                <p className="text-xs text-[#24201D]/80">{r.comment}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => updateReview(r.id, 'approved', r.is_featured)}
                  className="rounded-full bg-emerald-600 px-3 py-1.5 font-bold text-[#FFFFFF]"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => updateReview(r.id, 'hidden', false)}
                  className="rounded-full border border-[#4A2615]/20 px-3 py-1.5 font-bold text-[#4A2615]"
                >
                  Hide
                </button>
                <button
                  type="button"
                  onClick={() => updateReview(r.id, 'approved', !r.is_featured)}
                  className="rounded-full bg-[#FFD45D] px-3 py-1.5 font-bold text-[#4A2615]"
                >
                  {r.is_featured ? 'Unfeature' : 'Feature'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteReview(r.id)}
                  className="rounded-full p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
