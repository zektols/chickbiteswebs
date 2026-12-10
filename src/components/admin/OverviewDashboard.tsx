'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Clock,
  DollarSign,
  Package,
  ShoppingCart,
  XCircle,
} from 'lucide-react';
import { formatDateTimeID, formatExactIDR, formatOrderStatusLabel } from '@/lib/utils/format';
import { useToast } from '@/components/providers/ToastProvider';
import { OverviewCharts } from './OverviewCharts';

interface OrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  grand_total: number;
  payment_status: string;
  order_status: string;
  created_at: string;
  items?: Array<{ product_name: string; variant_name?: string | null; quantity: number; subtotal: number }>;
}

interface AdminNotifRow {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export function OverviewDashboard({
  orders,
  activeProductsCount,
  lowStockItems,
  customersCount,
  customers = [],
  notifications,
  recentLogs,
}: {
  orders: OrderRow[];
  activeProductsCount: number;
  lowStockItems: Array<{ id: string; stock_quantity: number; low_stock_threshold: number; product?: { name: string } | null }>;
  customersCount: number;
  customers?: Array<{ created_at: string }>;
  notifications: AdminNotifRow[];
  recentLogs: Array<{ id: string; actor_email: string; action: string; entity_type: string; created_at: string }>;
}) {
  const { showToast } = useToast();
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'month' | 'custom'>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [notifList, setNotifList] = useState(notifications);

  const filteredOrders = useMemo(() => {
    const now = new Date();
    return orders.filter((o) => {
      const created = new Date(o.created_at);
      if (range === 'today') {
        return created.toDateString() === now.toDateString();
      }
      if (range === '7d') {
        return now.getTime() - created.getTime() <= 7 * 86400_000;
      }
      if (range === '30d') {
        return now.getTime() - created.getTime() <= 30 * 86400_000;
      }
      if (range === 'month') {
        return (
          created.getMonth() === now.getMonth() &&
          created.getFullYear() === now.getFullYear()
        );
      }
      if (range === 'custom') {
        if (customStart && created < new Date(customStart)) return false;
        if (customEnd && created > new Date(`${customEnd}T23:59:59`)) return false;
      }
      return true;
    });
  }, [orders, range, customStart, customEnd]);

  const metrics = useMemo(() => {
    const paidOrders = filteredOrders.filter((o) => o.payment_status === 'paid');
    const totalRevenue = paidOrders.reduce((s, o) => s + Number(o.grand_total), 0);
    const pendingOrders = filteredOrders.filter((o) =>
      ['awaiting_payment', 'confirmed', 'preparing', 'ready'].includes(o.order_status)
    ).length;
    const pendingVerification = filteredOrders.filter(
      (o) => o.payment_status === 'under_verification'
    ).length;
    const completedOrders = filteredOrders.filter(
      (o) => o.order_status === 'completed'
    ).length;
    const cancelledOrders = filteredOrders.filter(
      (o) => o.order_status === 'cancelled'
    ).length;

    return {
      totalRevenue,
      totalOrders: filteredOrders.length,
      pendingOrders,
      pendingVerification,
      completedOrders,
      cancelledOrders,
    };
  }, [filteredOrders]);

  const bestSelling = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of filteredOrders) {
      if (o.order_status === 'cancelled') continue;
      for (const item of o.items ?? []) {
        map.set(item.product_name, (map.get(item.product_name) ?? 0) + item.quantity);
      }
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [filteredOrders]);

  const markAllRead = async () => {
    await fetch('/api/admin/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    setNotifList((prev) => prev.map((n) => ({ ...n, is_read: true })));
    showToast('Semua Notifikasi Ditandai Dibaca');
  };

  const cards = [
    { label: 'Total Revenue (Paid)', value: formatExactIDR(metrics.totalRevenue), icon: DollarSign },
    { label: 'Total Orders', value: String(metrics.totalOrders), icon: ShoppingCart },
    { label: 'Pending Orders', value: String(metrics.pendingOrders), icon: Clock },
    { label: 'Pending Payment Verif.', value: String(metrics.pendingVerification), icon: AlertTriangle },
    { label: 'Completed Orders', value: String(metrics.completedOrders), icon: CheckCheck },
    { label: 'Cancelled Orders', value: String(metrics.cancelledOrders), icon: XCircle },
    { label: 'Active Products', value: String(activeProductsCount), icon: Package },
    { label: 'Low Stock Products', value: String(lowStockItems.length), icon: AlertTriangle },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
            Operational Overview
          </h1>
          <p className="text-xs text-[#24201D]/65">
            Semua metrik dihitung langsung dari data database nyata ({customersCount} pelanggan terdaftar).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['today', '7d', '30d', 'month', 'custom'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                range === r
                  ? 'bg-[#4A2615] text-[#FFF8EB]'
                  : 'border border-[#4A2615]/15 bg-[#FFFFFF] text-[#4A2615]'
              }`}
            >
              {r === 'today'
                ? 'Today'
                : r === '7d'
                  ? '7 Days'
                  : r === '30d'
                    ? '30 Days'
                    : r === 'month'
                      ? 'This Month'
                      : 'Custom'}
            </button>
          ))}
        </div>
      </div>

      {range === 'custom' && (
        <div className="flex flex-wrap gap-3 rounded-2xl border border-[#4A2615]/10 bg-[#FFFFFF] p-4 text-xs">
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="rounded-xl border border-[#4A2615]/15 px-3 py-2"
          />
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="rounded-xl border border-[#4A2615]/15 px-3 py-2"
          />
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-2xl border border-[#4A2615]/12 bg-[#FFFFFF] p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#4A2615]/60">
                  {c.label}
                </span>
                <Icon className="h-4 w-4 text-[#E97826]" />
              </div>
              <p className="mt-3 font-display text-2xl font-extrabold text-[#4A2615]">
                {c.value}
              </p>
            </div>
          );
        })}
      </div>

      <OverviewCharts orders={filteredOrders} customers={customers} />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Best Selling + Recent Orders */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#4A2615]">
                Best-Selling Products
              </h2>
              <Link href="/admin/reports" className="text-xs font-bold text-[#E97826]">
                Full Reports →
              </Link>
            </div>
            {bestSelling.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-[#FFF8EB] p-6 text-center text-xs text-[#24201D]/65">
                Belum ada data penjualan pada rentang waktu ini.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {bestSelling.map(([name, qty]) => (
                  <div key={name} className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[#4A2615]">{name}</span>
                    <span className="font-mono-code rounded-full bg-[#FFF8EB] px-3 py-1 text-xs font-bold text-[#E97826]">
                      {qty} terjual
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#4A2615]">
                Recent Orders
              </h2>
              <Link href="/admin/orders" className="text-xs font-bold text-[#E97826]">
                Kelola Orders →
              </Link>
            </div>
            {filteredOrders.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-[#FFF8EB] p-6 text-center text-xs text-[#24201D]/65">
                Belum ada pesanan masuk.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#4A2615]/10 text-[#4A2615]/60 uppercase">
                      <th className="py-2">Order ID</th>
                      <th className="py-2">Customer</th>
                      <th className="py-2">Total</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#4A2615]/10">
                    {filteredOrders.slice(0, 6).map((o) => (
                      <tr key={o.id}>
                        <td className="py-2.5 font-mono-code font-bold text-[#4A2615]">
                          {o.order_number}
                        </td>
                        <td className="py-2.5">{o.customer_name}</td>
                        <td className="py-2.5 font-semibold">{formatExactIDR(o.grand_total)}</td>
                        <td className="py-2.5">{formatOrderStatusLabel(o.order_status)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Notifications & Low Stock + Activity */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#E97826]" />
                <h2 className="font-display text-xl font-bold text-[#4A2615]">
                  Admin Notifications
                </h2>
              </div>
              {notifList.some((n) => !n.is_read) && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-xs font-bold text-[#E97826]"
                >
                  Tandai dibaca
                </button>
              )}
            </div>
            {notifList.length === 0 ? (
              <p className="mt-4 text-xs text-[#24201D]/65">Belum ada notifikasi sistem.</p>
            ) : (
              <div className="mt-4 space-y-2.5 max-h-60 overflow-y-auto">
                {notifList.slice(0, 8).map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-2xl p-3 text-xs ${
                      n.is_read ? 'bg-[#FFF8EB]/50' : 'bg-[#FFD45D]/25 border border-[#F2B64D]'
                    }`}
                  >
                    <p className="font-bold text-[#4A2615]">{n.title}</p>
                    <p className="mt-0.5 text-[#24201D]/75">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6">
            <h2 className="font-display text-xl font-bold text-[#4A2615]">
              Low-Stock Alerts & Activity
            </h2>
            {lowStockItems.length > 0 && (
              <div className="mt-3 space-y-2">
                {lowStockItems.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900"
                  >
                    <span>{inv.product?.name || 'Produk'}</span>
                    <span className="font-bold">Sisa {inv.stock_quantity}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 space-y-2 border-t border-[#4A2615]/10 pt-3">
              {recentLogs.length === 0 ? (
                <p className="text-xs text-[#24201D]/60">Belum ada catatan aktivitas admin.</p>
              ) : (
                recentLogs.slice(0, 5).map((log) => (
                  <div key={log.id} className="text-[11px] text-[#24201D]/75">
                    <span className="font-semibold text-[#4A2615]">{log.actor_email || 'System'}</span>{' '}
                    • {log.action} ({formatDateTimeID(log.created_at)})
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
