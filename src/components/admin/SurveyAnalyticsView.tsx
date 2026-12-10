'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Trash2 } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';
import { formatDateTimeID } from '@/lib/utils/format';

interface SurveyRow {
  id: string;
  full_name: string;
  email: string;
  preferred_product: string;
  favorite_cilin_flavor: string;
  snack_frequency: string;
  reason: string;
  created_at: string;
}

export function SurveyAnalyticsView({
  responses,
}: {
  responses: SurveyRow[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return responses.filter(
      (r) => !q || r.full_name.toLowerCase().includes(q)
    );
  }, [responses, search]);

  const analytics = useMemo(() => {
    const prodCounts = new Map<string, number>();
    const flavorCounts = new Map<string, number>();

    for (const r of responses) {
      prodCounts.set(r.preferred_product, (prodCounts.get(r.preferred_product) ?? 0) + 1);
      if (r.favorite_cilin_flavor) {
        flavorCounts.set(
          r.favorite_cilin_flavor,
          (flavorCounts.get(r.favorite_cilin_flavor) ?? 0) + 1
        );
      }
    }

    const topProduct = [...prodCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
    const topFlavor = [...flavorCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '-';

    return {
      total: responses.length,
      topProduct,
      topFlavor,
      prodBreakdown: [...prodCounts.entries()],
      flavorBreakdown: [...flavorCounts.entries()],
    };
  }, [responses]);

  const exportCsv = () => {
    const header = ['Name', 'Email', 'Preferred Product', 'Favorite Flavor', 'Frequency', 'Reason', 'Date'];
    const rows = filtered.map((r) => [
      `"${r.full_name}"`,
      r.email || '',
      r.preferred_product,
      r.favorite_cilin_flavor,
      r.snack_frequency,
      `"${(r.reason || '').replace(/"/g, '""')}"`,
      r.created_at,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chickbites-survey-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteRow = async (id: string) => {
    await fetch(`/api/admin/survey?id=${id}`, { method: 'DELETE' });
    showToast('Respon Dihapus');
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
            Find Your Match Analytics
          </h1>
          <p className="text-xs text-[#24201D]/65">
            Insight preferensi rasa dan frekuensi camilan langsung dari responden.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#4A2615] px-4 py-2 text-xs font-bold text-[#FFF8EB]"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#4A2615]/12 bg-[#FFFFFF] p-5">
          <p className="text-[11px] font-bold uppercase text-[#4A2615]/60">Total Respondents</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#4A2615]">
            {analytics.total}
          </p>
        </div>
        <div className="rounded-2xl border border-[#4A2615]/12 bg-[#FFFFFF] p-5">
          <p className="text-[11px] font-bold uppercase text-[#4A2615]/60">Most Popular Product</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#E97826]">
            {analytics.topProduct}
          </p>
        </div>
        <div className="rounded-2xl border border-[#4A2615]/12 bg-[#FFFFFF] p-5">
          <p className="text-[11px] font-bold uppercase text-[#4A2615]/60">Most Popular Flavor</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#4A2615]">
            {analytics.topFlavor}
          </p>
        </div>
      </div>

      {/* Distribution Bars */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#4A2615]">
            Cilin vs Es Teh Preference
          </h2>
          {analytics.prodBreakdown.length === 0 ? (
            <p className="text-xs text-[#24201D]/65">Belum ada data survey.</p>
          ) : (
            analytics.prodBreakdown.map(([label, count]) => {
              const pct = Math.round((count / analytics.total) * 100);
              return (
                <div key={label} className="space-y-1 text-xs">
                  <div className="flex justify-between font-bold text-[#4A2615]">
                    <span>{label}</span>
                    <span>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#FFF8EB]">
                    <div className="h-full rounded-full bg-[#E97826]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#4A2615]">
            Favorite Cilin Flavor
          </h2>
          {analytics.flavorBreakdown.length === 0 ? (
            <p className="text-xs text-[#24201D]/65">Belum ada data rasa.</p>
          ) : (
            analytics.flavorBreakdown.map(([label, count]) => {
              const pct = Math.round((count / analytics.total) * 100);
              return (
                <div key={label} className="space-y-1 text-xs">
                  <div className="flex justify-between font-bold text-[#4A2615]">
                    <span>{label}</span>
                    <span>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#FFF8EB]">
                    <div className="h-full rounded-full bg-[#4A2615]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Respondent Table */}
      <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-[#4A2615]">
            Individual Respondent Records
          </h2>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama responden..."
            className="rounded-full border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-1.5 text-xs"
          />
        </div>

        {filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#24201D]/65">
            Belum ada data responden.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#4A2615]/10 uppercase text-[#4A2615]/70">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 pr-3">Flavor</th>
                  <th className="py-2 pr-3">Frequency</th>
                  <th className="py-2 pr-3">Reason</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#4A2615]/10">
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-3 font-bold text-[#4A2615]">{r.full_name}</td>
                    <td className="py-2.5 pr-3">{r.preferred_product}</td>
                    <td className="py-2.5 pr-3">{r.favorite_cilin_flavor || '-'}</td>
                    <td className="py-2.5 pr-3">{r.snack_frequency}</td>
                    <td className="py-2.5 pr-3 max-w-xs">{r.reason}</td>
                    <td className="py-2.5 pr-3">{formatDateTimeID(r.created_at)}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => deleteRow(r.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
