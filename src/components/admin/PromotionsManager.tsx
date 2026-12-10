'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';

export function PromotionsManager({
  promotions,
  discounts,
}: {
  promotions: Array<{
    id: string;
    title: string;
    subtitle: string;
    placement: string;
    is_active: boolean;
  }>;
  discounts: Array<{
    id: string;
    code: string;
    discount_type: string;
    discount_value: number;
    used_count: number;
    is_active: boolean;
  }>;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [promoTitle, setPromoTitle] = useState('');
  const [promoSubtitle, setPromoSubtitle] = useState('');
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountVal, setDiscountVal] = useState('10');

  const createPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: 'promotion',
        action: 'create',
        payload: { title: promoTitle, subtitle: promoSubtitle, placement: 'banner', is_active: true },
      }),
    });
    setPromoTitle('');
    setPromoSubtitle('');
    showToast('Banner Promo Dibuat');
    router.refresh();
  };

  const createDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: 'discount',
        action: 'create',
        payload: {
          code,
          discount_type: discountType,
          discount_value: Number(discountVal || 0),
          is_active: true,
        },
      }),
    });
    setCode('');
    showToast('Kode Diskon Dibuat');
    router.refresh();
  };

  const toggleItem = async (target: 'promotion' | 'discount', id: string, current: boolean) => {
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target, action: 'toggle', id, payload: { is_active: !current } }),
    });
    router.refresh();
  };

  const deleteItem = async (target: 'promotion' | 'discount', id: string) => {
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target, action: 'delete', id }),
    });
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
        Promotions & Discount Codes
      </h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#4A2615]">Promotional Banners</h2>
          <form onSubmit={createPromo} className="space-y-2.5">
            <input
              required
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              placeholder="Judul Promo"
              className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs"
            />
            <input
              value={promoSubtitle}
              onChange={(e) => setPromoSubtitle(e.target.value)}
              placeholder="Subjudul / detail promo"
              className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-full bg-[#4A2615] px-4 py-2 text-xs font-bold text-[#FFF8EB]"
            >
              <Plus className="h-3.5 w-3.5" />
              Buat Promo
            </button>
          </form>

          <div className="space-y-2 pt-2">
            {promotions.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl bg-[#FFF8EB]/70 p-3 text-xs">
                <div>
                  <p className="font-bold text-[#4A2615]">{p.title}</p>
                  <p className="text-[#24201D]/65">{p.subtitle}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleItem('promotion', p.id, p.is_active)}
                    className="font-bold text-[#E97826]"
                  >
                    {p.is_active ? 'Active' : 'Inactive'}
                  </button>
                  <button type="button" onClick={() => deleteItem('promotion', p.id)} className="text-red-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#4A2615]">Discount Codes</h2>
          <form onSubmit={createDiscount} className="grid grid-cols-3 gap-2">
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="KODE"
              className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 font-mono-code text-xs uppercase"
            />
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
              className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs"
            >
              <option value="percentage">Percent (%)</option>
              <option value="fixed">Fixed (IDR)</option>
            </select>
            <input
              type="number"
              min={1}
              value={discountVal}
              onChange={(e) => setDiscountVal(e.target.value)}
              className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="col-span-3 inline-flex items-center justify-center gap-1 rounded-full bg-[#E97826] py-2 text-xs font-bold text-[#FFFFFF]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Kode Diskon
            </button>
          </form>

          <div className="space-y-2 pt-2">
            {discounts.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-xl bg-[#FFF8EB]/70 p-3 text-xs">
                <div>
                  <p className="font-mono-code font-bold text-[#4A2615]">{d.code}</p>
                  <p className="text-[#24201D]/65">
                    {d.discount_type === 'percentage' ? `${d.discount_value}%` : `Rp ${d.discount_value}`} • Dipakai {d.used_count}x
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleItem('discount', d.id, d.is_active)}
                    className="font-bold text-[#E97826]"
                  >
                    {d.is_active ? 'Active' : 'Inactive'}
                  </button>
                  <button type="button" onClick={() => deleteItem('discount', d.id)} className="text-red-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
