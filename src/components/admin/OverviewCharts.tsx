'use client';

import React, { useMemo, useState } from 'react';
import { formatExactIDR, formatOrderStatusLabel } from '@/lib/utils/format';

/**
 * Operational charts for the admin overview.
 * Pure SVG/CSS (no chart library) — every value is derived from the
 * orders/customers passed in, which come straight from Supabase.
 */

interface ChartOrder {
  grand_total: number;
  payment_status: string;
  order_status: string;
  created_at: string;
  items?: Array<{ product_name: string; variant_name?: string | null; quantity: number }>;
}

const DAY = 86_400_000;
const C = {
  choc: '#4A2615',
  orange: '#E97826',
  yellow: '#FFD45D',
  gold: '#F2B64D',
  cream: '#FFF8EB',
  ink: '#24201D',
};

function dayKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

function buildDays(orders: ChartOrder[]) {
  if (orders.length === 0) return [];
  const times = orders.map((o) => new Date(o.created_at).getTime());
  const end = new Date(Math.max(...times, Date.now() - 0));
  const start = new Date(Math.min(...times));
  start.setHours(0, 0, 0, 0);
  const span = Math.min(60, Math.max(7, Math.ceil((end.getTime() - start.getTime()) / DAY) + 1));
  const first = new Date(end.getTime() - (span - 1) * DAY);
  first.setHours(0, 0, 0, 0);
  return Array.from({ length: span }, (_, i) => dayKey(new Date(first.getTime() + i * DAY)));
}

function Panel({
  title,
  hint,
  children,
  className = '',
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 ${className}`}
      aria-label={title}
    >
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-[#4A2615]">{title}</h2>
        {hint && <span className="text-[11px] text-[#24201D]/55">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

function Empty({ text = 'Belum ada data pada rentang waktu ini.' }: { text?: string }) {
  return <p className="py-8 text-center text-xs text-[#24201D]/55">{text}</p>;
}

function HBars({ rows, format }: { rows: Array<[string, number]>; format?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (rows.length === 0) return <Empty />;
  return (
    <ul className="space-y-2.5">
      {rows.map(([label, value], i) => (
        <li key={label} className="text-xs">
          <div className="mb-1 flex justify-between gap-2">
            <span className="truncate font-semibold text-[#4A2615]">{label}</span>
            <span className="font-mono-code text-[#24201D]/70">{format ? format(value) : value}</span>
          </div>
          <div className="h-2 rounded-full bg-[#FFF8EB]">
            <div
              className="h-2 rounded-full transition-[width] duration-700"
              style={{
                width: `${(value / max) * 100}%`,
                background: i === 0 ? C.orange : C.gold,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function OverviewCharts({
  orders,
  customers,
}: {
  orders: ChartOrder[];
  customers: Array<{ created_at: string }>;
}) {
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue');
  const [hover, setHover] = useState<number | null>(null);

  const series = useMemo(() => {
    const days = buildDays(orders);
    const map = new Map(days.map((d) => [d, { revenue: 0, orders: 0 }]));
    for (const o of orders) {
      const k = dayKey(new Date(o.created_at));
      const slot = map.get(k);
      if (!slot) continue;
      slot.orders += 1;
      if (o.payment_status === 'paid' || o.payment_status === 'refunded') {
        if (o.payment_status === 'paid') slot.revenue += Number(o.grand_total);
      }
    }
    return days.map((d) => ({ day: d, ...map.get(d)! }));
  }, [orders]);

  const statusDist = useMemo(() => {
    const m = new Map<string, number>();
    for (const o of orders) m.set(o.order_status, (m.get(o.order_status) ?? 0) + 1);
    return [...m.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => [formatOrderStatusLabel(k), v] as [string, number]);
  }, [orders]);

  const flavors = useMemo(() => {
    const m = new Map<string, number>();
    for (const o of orders) {
      if (o.order_status === 'cancelled') continue;
      for (const it of o.items ?? []) {
        // Flavors may be modelled as variants ("Keju") or as separate Cilin
        // products with a generic pack variant ("Cilin Keju" / "Regular Pack").
        const variant = it.variant_name?.trim() ?? '';
        const generic = !variant || /^(default|regular|standar)/i.test(variant);
        const name = generic
          ? /^cilin\s+/i.test(it.product_name)
            ? it.product_name.replace(/^cilin\s+/i, '')
            : ''
          : variant;
        if (!name) continue;
        m.set(name, (m.get(name) ?? 0) + it.quantity);
      }
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [orders]);

  const payStats = useMemo(() => {
    const m = { paid: 0, under_verification: 0, rejected: 0, awaiting_payment: 0, refunded: 0 };
    for (const o of orders) {
      if (o.payment_status in m) m[o.payment_status as keyof typeof m] += 1;
    }
    return m;
  }, [orders]);

  const growth = useMemo(() => {
    const days = buildDays(customers.map((c) => ({ ...c, grand_total: 0, payment_status: '', order_status: '' })));
    if (days.length === 0) return [];
    const firstDay = days[0];
    let running = customers.filter((c) => dayKey(new Date(c.created_at)) < firstDay).length;
    const perDay = new Map<string, number>();
    for (const c of customers) {
      const k = dayKey(new Date(c.created_at));
      perDay.set(k, (perDay.get(k) ?? 0) + 1);
    }
    return days.map((d) => {
      running += perDay.get(d) ?? 0;
      return { day: d, total: running };
    });
  }, [customers]);

  // ---- main time-series chart geometry
  const W = 640;
  const H = 200;
  const PAD = 8;
  const values = series.map((s) => (metric === 'revenue' ? s.revenue : s.orders));
  const maxV = Math.max(1, ...values);
  const barW = series.length ? (W - PAD * 2) / series.length : 0;
  const hovered = hover !== null ? series[hover] : null;

  const totalPay = Object.values(payStats).reduce((a, b) => a + b, 0);
  const payRows: Array<{ key: keyof typeof payStats; label: string; color: string }> = [
    { key: 'paid', label: 'Paid', color: C.choc },
    { key: 'under_verification', label: 'Under Verification', color: C.orange },
    { key: 'awaiting_payment', label: 'Awaiting Payment', color: C.gold },
    { key: 'rejected', label: 'Rejected', color: '#B42318' },
    { key: 'refunded', label: 'Refunded', color: '#8A7F76' },
  ];

  const gMax = Math.max(1, ...growth.map((g) => g.total));
  const gPath = growth
    .map((g, i) => {
      const x = (i / Math.max(1, growth.length - 1)) * (W - PAD * 2) + PAD;
      const y = H - PAD - (g.total / gMax) * (H - PAD * 2);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Panel
        title={metric === 'revenue' ? 'Revenue over time' : 'Orders over time'}
        hint={metric === 'revenue' ? 'Hanya pesanan berstatus Paid' : 'Semua pesanan masuk'}
        className="lg:col-span-8"
      >
        <div className="mb-3 flex gap-1.5" role="tablist">
          {(['revenue', 'orders'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={metric === m}
              onClick={() => setMetric(m)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition ${
                metric === m ? 'bg-[#4A2615] text-[#FFF8EB]' : 'bg-[#FFF8EB] text-[#4A2615]'
              }`}
            >
              {m === 'revenue' ? 'Revenue' : 'Orders'}
            </button>
          ))}
        </div>
        {series.length === 0 ? (
          <Empty />
        ) : (
          <>
            <p className="mb-2 h-5 text-xs text-[#24201D]/75">
              {hovered
                ? `${new Date(hovered.day).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} — ${
                    metric === 'revenue' ? formatExactIDR(hovered.revenue) : `${hovered.orders} pesanan`
                  }`
                : `Total: ${
                    metric === 'revenue'
                      ? formatExactIDR(values.reduce((a, b) => a + b, 0))
                      : `${values.reduce((a, b) => a + b, 0)} pesanan`
                  }`}
            </p>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-48 w-full"
              preserveAspectRatio="none"
              onMouseLeave={() => setHover(null)}
            >
              {[0.25, 0.5, 0.75].map((f) => (
                <line
                  key={f}
                  x1={0}
                  x2={W}
                  y1={H * f}
                  y2={H * f}
                  stroke={C.choc}
                  strokeOpacity={0.07}
                />
              ))}
              {series.map((s, i) => {
                const v = values[i];
                const h = (v / maxV) * (H - PAD * 2);
                return (
                  <g key={s.day} onMouseEnter={() => setHover(i)}>
                    <rect x={PAD + i * barW} y={0} width={barW} height={H} fill="transparent" />
                    <rect
                      x={PAD + i * barW + barW * 0.18}
                      y={H - PAD - h}
                      width={barW * 0.64}
                      height={Math.max(h, v > 0 ? 2 : 0)}
                      rx={Math.min(4, barW * 0.3)}
                      fill={hover === i ? C.orange : C.choc}
                      fillOpacity={hover === null || hover === i ? 1 : 0.55}
                    />
                  </g>
                );
              })}
            </svg>
            <div className="mt-1 flex justify-between text-[10px] text-[#24201D]/50">
              <span>{new Date(series[0].day).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
              <span>
                {new Date(series[series.length - 1].day).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                })}
              </span>
            </div>
          </>
        )}
      </Panel>

      <Panel title="Order status" className="lg:col-span-4">
        <HBars rows={statusDist} />
      </Panel>

      <Panel title="Payment verification" hint={`${totalPay} pembayaran`} className="lg:col-span-4">
        {totalPay === 0 ? (
          <Empty />
        ) : (
          <>
            <div className="flex h-3 overflow-hidden rounded-full bg-[#FFF8EB]">
              {payRows.map((r) =>
                payStats[r.key] ? (
                  <div
                    key={r.key}
                    style={{ width: `${(payStats[r.key] / totalPay) * 100}%`, background: r.color }}
                    title={`${r.label}: ${payStats[r.key]}`}
                  />
                ) : null
              )}
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-2 text-xs">
              {payRows.map((r) => (
                <li key={r.key} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />
                  <span className="text-[#24201D]/75">{r.label}</span>
                  <span className="ml-auto font-bold text-[#4A2615]">{payStats[r.key]}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      <Panel title="Most popular flavors" hint="Qty terjual per varian" className="lg:col-span-4">
        <HBars rows={flavors} />
      </Panel>

      <Panel title="Customer growth" hint={`${customers.length} pelanggan total`} className="lg:col-span-4">
        {growth.length === 0 ? (
          <Empty text="Belum ada pelanggan terdaftar." />
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} className="h-40 w-full" preserveAspectRatio="none">
            <path
              d={`${gPath} L${W - PAD},${H - PAD} L${PAD},${H - PAD} Z`}
              fill={C.yellow}
              fillOpacity={0.35}
            />
            <path d={gPath} fill="none" stroke={C.orange} strokeWidth={3} vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </Panel>
    </div>
  );
}
