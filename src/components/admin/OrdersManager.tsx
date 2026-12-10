'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Download, Eye, MessageCircle } from 'lucide-react';
import {
  formatDateTimeID,
  formatExactIDR,
  formatOrderStatusLabel,
  formatPaymentStatusLabel,
  toWhatsAppUrl,
} from '@/lib/utils/format';

interface OrderItemRow {
  product_name: string;
  variant_name: string;
  quantity: number;
}

interface OrderListRow {
  id: string;
  order_number: string;
  customer_name: string;
  whatsapp_number: string;
  grand_total: number;
  payment_status: string;
  order_status: string;
  created_at: string;
  items?: OrderItemRow[];
}

const STATUS_FILTERS = [
  { key: 'all', label: 'All Orders' },
  { key: 'awaiting_payment', label: 'Awaiting Payment' },
  { key: 'payment_under_verification', label: 'Under Verification' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export function OrdersManager({ initialOrders }: { initialOrders: OrderListRow[] }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialOrders.filter((o) => {
      const statusOk = filter === 'all' || o.order_status === filter;
      const searchOk =
        !q ||
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.whatsapp_number.includes(q);
      return statusOk && searchOk;
    });
  }, [initialOrders, filter, search]);

  const exportCsv = () => {
    const header = ['Order ID', 'Customer', 'WhatsApp', 'Date', 'Total', 'Payment', 'Status'];
    const rows = filtered.map((o) => [
      o.order_number,
      `"${o.customer_name}"`,
      o.whatsapp_number,
      o.created_at,
      o.grand_total,
      o.payment_status,
      o.order_status,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chickbites-orders-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
            Order Management
          </h1>
          <p className="text-xs text-[#24201D]/65">
            Kelola siklus pesanan dari pembayaran hingga selesai.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-full border border-[#4A2615]/20 bg-[#FFFFFF] px-4 py-2 text-xs font-bold text-[#4A2615] hover:border-[#E97826]"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#4A2615]/12 bg-[#FFFFFF] p-4">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                filter === f.key
                  ? 'bg-[#4A2615] text-[#FFF8EB]'
                  : 'bg-[#FFF8EB] text-[#4A2615] hover:bg-[#FFD45D]/40'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari Order ID / Nama / WA..."
          className="rounded-full border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-1.5 text-xs focus:border-[#E97826] focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF]">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#24201D]/65">
            Tidak ada pesanan untuk filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#4A2615]/10 bg-[#FFF8EB]/60 text-[11px] uppercase text-[#4A2615]/70">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">WhatsApp</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#4A2615]/10">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FFF8EB]/40">
                    <td className="px-4 py-3 font-mono-code font-bold text-[#4A2615]">
                      {o.order_number}
                    </td>
                    <td className="px-4 py-3 font-semibold">{o.customer_name}</td>
                    <td className="px-4 py-3">
                      <a
                        href={toWhatsAppUrl(o.whatsapp_number)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#E97826] hover:underline"
                      >
                        <MessageCircle className="h-3 w-3" />
                        {o.whatsapp_number}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-[#24201D]/70">
                      {formatDateTimeID(o.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      {(o.items ?? [])
                        .map((i) => `${i.product_name} (${i.quantity})`)
                        .join(', ')}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#4A2615]">
                      {formatExactIDR(o.grand_total)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-[#FFF8EB] px-2.5 py-1 font-semibold text-[#4A2615]">
                        {formatPaymentStatusLabel(o.payment_status)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-[#FFD45D]/40 px-2.5 py-1 font-bold text-[#4A2615]">
                        {formatOrderStatusLabel(o.order_status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="inline-flex items-center gap-1 rounded-full bg-[#4A2615] px-3 py-1.5 text-[11px] font-bold text-[#FFF8EB] hover:bg-[#E97826]"
                      >
                        <Eye className="h-3 w-3" />
                        Detail
                      </Link>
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
