'use client';

import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { formatDateTimeID, formatExactIDR } from '@/lib/utils/format';

type ReportType =
  | 'sales'
  | 'orders'
  | 'products'
  | 'revenue'
  | 'payments'
  | 'inventory'
  | 'customers'
  | 'survey';

export function ReportsCenter({
  orders,
  payments,
  inventory,
  customers,
  surveys,
}: {
  orders: Array<{
    order_number: string;
    customer_name: string;
    grand_total: number;
    payment_status: string;
    order_status: string;
    created_at: string;
    items?: Array<{ product_name: string; quantity: number; subtotal: number }>;
  }>;
  payments: Array<{
    payment_number: string;
    amount: number;
    payment_status: string;
    verification_status: string;
    created_at: string;
  }>;
  inventory: Array<{
    stock_quantity: number;
    reserved_quantity: number;
    product?: { name: string } | null;
  }>;
  customers: Array<{ full_name: string; whatsapp_number: string; email: string; created_at: string }>;
  surveys: Array<{ full_name: string; preferred_product: string; favorite_cilin_flavor: string; created_at: string }>;
}) {
  const [reportType, setReportType] = useState<ReportType>('sales');
  const [statusFilter, setStatusFilter] = useState('all');

  const productPerf = useMemo(() => {
    const map = new Map<string, { qty: number; revenue: number }>();
    for (const o of orders) {
      if (o.order_status === 'cancelled') continue;
      for (const item of o.items ?? []) {
        const cur = map.get(item.product_name) ?? { qty: 0, revenue: 0 };
        map.set(item.product_name, {
          qty: cur.qty + item.quantity,
          revenue: cur.revenue + Number(item.subtotal),
        });
      }
    }
    return [...map.entries()].map(([name, val]) => ({ name, ...val }));
  }, [orders]);

  const exportCsv = () => {
    let lines: string[] = [];
    if (reportType === 'orders' || reportType === 'sales' || reportType === 'revenue') {
      lines = [
        'OrderNumber,Customer,Total,PaymentStatus,OrderStatus,Date',
        ...orders.map((o) =>
          [o.order_number, `"${o.customer_name}"`, o.grand_total, o.payment_status, o.order_status, o.created_at].join(',')
        ),
      ];
    } else if (reportType === 'products') {
      lines = [
        'Product,UnitsSold,Revenue',
        ...productPerf.map((p) => [`"${p.name}"`, p.qty, p.revenue].join(',')),
      ];
    } else if (reportType === 'payments') {
      lines = [
        'PaymentNumber,Amount,PaymentStatus,Verification,Date',
        ...payments.map((p) =>
          [p.payment_number, p.amount, p.payment_status, p.verification_status, p.created_at].join(',')
        ),
      ];
    } else if (reportType === 'inventory') {
      lines = [
        'Product,OnHand,Reserved',
        ...inventory.map((i) => [`"${i.product?.name || ''}"`, i.stock_quantity, i.reserved_quantity].join(',')),
      ];
    } else if (reportType === 'customers') {
      lines = [
        'Name,WhatsApp,Email,Registered',
        ...customers.map((c) => [`"${c.full_name}"`, c.whatsapp_number, c.email, c.created_at].join(',')),
      ];
    } else {
      lines = [
        'Name,Product,Flavor,Date',
        ...surveys.map((s) => [`"${s.full_name}"`, s.preferred_product, s.favorite_cilin_flavor, s.created_at].join(',')),
      ];
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chickbites-${reportType}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
            Reporting Center
          </h1>
          <p className="text-xs text-[#24201D]/65">
            Laporan real-time berbasis catatan database aktual.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#4A2615]/20 bg-[#FFFFFF] px-4 py-2 text-xs font-bold text-[#4A2615]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </button>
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

      <div className="no-print flex flex-wrap gap-2">
        {(
          [
            ['sales', 'Sales Report'],
            ['orders', 'Order Report'],
            ['products', 'Product Performance'],
            ['revenue', 'Revenue Report'],
            ['payments', 'Payment Report'],
            ['inventory', 'Inventory Report'],
            ['customers', 'Customer Report'],
            ['survey', 'Survey Report'],
          ] as Array<[ReportType, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setReportType(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              reportType === key
                ? 'bg-[#4A2615] text-[#FFF8EB]'
                : 'border border-[#4A2615]/15 bg-[#FFFFFF] text-[#4A2615]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 overflow-x-auto">
        {(reportType === 'sales' || reportType === 'orders' || reportType === 'revenue') && (
          <>
            <div className="no-print mb-4 flex justify-end">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-1.5 text-xs"
              >
                <option value="all">Semua Status</option>
                <option value="completed">Completed</option>
                <option value="confirmed">Confirmed</option>
                <option value="awaiting_payment">Awaiting Payment</option>
              </select>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#4A2615]/10 uppercase text-[#4A2615]/70">
                <tr>
                  <th className="py-2">Order ID</th>
                  <th className="py-2">Customer</th>
                  <th className="py-2">Total</th>
                  <th className="py-2">Payment</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#4A2615]/10">
                {orders
                  .filter((o) => statusFilter === 'all' || o.order_status === statusFilter)
                  .map((o) => (
                    <tr key={o.order_number}>
                      <td className="py-2.5 font-mono-code font-bold">{o.order_number}</td>
                      <td className="py-2.5">{o.customer_name}</td>
                      <td className="py-2.5 font-bold">{formatExactIDR(o.grand_total)}</td>
                      <td className="py-2.5">{o.payment_status}</td>
                      <td className="py-2.5">{o.order_status}</td>
                      <td className="py-2.5">{formatDateTimeID(o.created_at)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </>
        )}

        {reportType === 'products' && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#4A2615]/10 uppercase text-[#4A2615]/70">
              <tr>
                <th className="py-2">Product</th>
                <th className="py-2">Units Sold</th>
                <th className="py-2">Gross Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#4A2615]/10">
              {productPerf.map((p) => (
                <tr key={p.name}>
                  <td className="py-2.5 font-bold">{p.name}</td>
                  <td className="py-2.5">{p.qty}</td>
                  <td className="py-2.5 font-bold">{formatExactIDR(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {reportType === 'payments' && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#4A2615]/10 uppercase text-[#4A2615]/70">
              <tr>
                <th className="py-2">Payment #</th>
                <th className="py-2">Amount</th>
                <th className="py-2">Payment Status</th>
                <th className="py-2">Verification</th>
                <th className="py-2">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#4A2615]/10">
              {payments.map((p) => (
                <tr key={p.payment_number}>
                  <td className="py-2.5 font-mono-code font-bold">{p.payment_number}</td>
                  <td className="py-2.5 font-bold">{formatExactIDR(p.amount)}</td>
                  <td className="py-2.5">{p.payment_status}</td>
                  <td className="py-2.5">{p.verification_status}</td>
                  <td className="py-2.5">{formatDateTimeID(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {reportType === 'inventory' && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#4A2615]/10 uppercase text-[#4A2615]/70">
              <tr>
                <th className="py-2">Product</th>
                <th className="py-2">On Hand</th>
                <th className="py-2">Reserved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#4A2615]/10">
              {inventory.map((i, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 font-bold">{i.product?.name || '-'}</td>
                  <td className="py-2.5">{i.stock_quantity}</td>
                  <td className="py-2.5">{i.reserved_quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {reportType === 'customers' && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#4A2615]/10 uppercase text-[#4A2615]/70">
              <tr>
                <th className="py-2">Name</th>
                <th className="py-2">WhatsApp</th>
                <th className="py-2">Email</th>
                <th className="py-2">Registered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#4A2615]/10">
              {customers.map((c, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 font-bold">{c.full_name}</td>
                  <td className="py-2.5">{c.whatsapp_number}</td>
                  <td className="py-2.5">{c.email || '-'}</td>
                  <td className="py-2.5">{formatDateTimeID(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {reportType === 'survey' && (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#4A2615]/10 uppercase text-[#4A2615]/70">
              <tr>
                <th className="py-2">Respondent</th>
                <th className="py-2">Preferred Product</th>
                <th className="py-2">Flavor</th>
                <th className="py-2">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#4A2615]/10">
              {surveys.map((s, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 font-bold">{s.full_name}</td>
                  <td className="py-2.5">{s.preferred_product}</td>
                  <td className="py-2.5">{s.favorite_cilin_flavor || '-'}</td>
                  <td className="py-2.5">{formatDateTimeID(s.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
