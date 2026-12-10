'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';
import { formatDateTimeID, formatExactIDR } from '@/lib/utils/format';

interface CustomerRow {
  id: string;
  full_name: string;
  whatsapp_number: string;
  email: string;
  status: string;
  internal_notes: string;
  created_at: string;
  totalOrders: number;
  totalSpending: number;
}

export function CustomersManager({
  initialCustomers,
}: {
  initialCustomers: CustomerRow[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CustomerRow | null>(null);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('active');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialCustomers.filter(
      (c) =>
        !q ||
        c.full_name.toLowerCase().includes(q) ||
        c.whatsapp_number.includes(q) ||
        (c.email || '').toLowerCase().includes(q)
    );
  }, [initialCustomers, search]);

  const exportCsv = () => {
    const header = ['Customer ID', 'Name', 'WhatsApp', 'Email', 'Registered', 'Total Orders', 'Total Spending', 'Status'];
    const rows = filtered.map((c) => [
      c.id,
      `"${c.full_name}"`,
      c.whatsapp_number,
      c.email || '',
      c.created_at,
      c.totalOrders,
      c.totalSpending,
      c.status,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chickbites-customers-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveCustomer = async () => {
    if (!selected) return;
    await fetch('/api/admin/customers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: selected.id,
        status,
        internalNotes: notes,
      }),
    });
    showToast('Data Customer Diperbarui');
    setSelected(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
            Customer Database
          </h1>
          <p className="text-xs text-[#24201D]/65">
            Total {initialCustomers.length} pelanggan tercatat.
          </p>
        </div>

        <div className="flex gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama / WA / email..."
            className="rounded-full border border-[#4A2615]/15 bg-[#FFFFFF] px-4 py-2 text-xs"
          />
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A2615] px-4 py-2 text-xs font-bold text-[#FFF8EB]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 overflow-hidden rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF]">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#24201D]/65">
              Belum ada data pelanggan.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#4A2615]/10 bg-[#FFF8EB]/60 uppercase text-[#4A2615]/70">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">WhatsApp</th>
                    <th className="px-4 py-3">Registered</th>
                    <th className="px-4 py-3">Orders</th>
                    <th className="px-4 py-3">Spending</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#4A2615]/10">
                  {filtered.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => {
                        setSelected(c);
                        setNotes(c.internal_notes || '');
                        setStatus(c.status || 'active');
                      }}
                      className="cursor-pointer hover:bg-[#FFF8EB]/50"
                    >
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#4A2615]">{c.full_name}</p>
                        <p className="text-[11px] text-[#24201D]/60">{c.email || '-'}</p>
                      </td>
                      <td className="px-4 py-3">{c.whatsapp_number}</td>
                      <td className="px-4 py-3">{formatDateTimeID(c.created_at)}</td>
                      <td className="px-4 py-3 font-bold">{c.totalOrders}</td>
                      <td className="px-4 py-3 font-bold text-[#E97826]">
                        {formatExactIDR(c.totalSpending)}
                      </td>
                      <td className="px-4 py-3 uppercase font-bold">{c.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4 h-fit">
          <h2 className="font-display text-xl font-bold text-[#4A2615]">Customer Detail</h2>
          {!selected ? (
            <p className="text-xs text-[#24201D]/65">
              Klik baris pelanggan untuk mengelola status & catatan internal.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              <p className="font-bold text-sm text-[#4A2615]">{selected.full_name}</p>
              <p>WA: {selected.whatsapp_number}</p>
              <p>Email: {selected.email || '-'}</p>
              <div>
                <label className="block font-bold text-[#4A2615]">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2"
                >
                  <option value="active">Active</option>
                  <option value="vip">VIP</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#4A2615]">Catatan Internal</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] p-2.5"
                />
              </div>
              <button
                type="button"
                onClick={saveCustomer}
                className="w-full rounded-full bg-[#4A2615] py-2.5 font-bold text-[#FFF8EB]"
              >
                Simpan Perubahan
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
