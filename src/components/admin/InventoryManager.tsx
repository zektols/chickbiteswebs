'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/providers/ToastProvider';
import { formatDateTimeID } from '@/lib/utils/format';

interface InventoryRow {
  id: string;
  stock_quantity: number;
  reserved_quantity: number;
  low_stock_threshold: number;
  product: { id: string; name: string; sku: string | null } | null;
  variant: { id: string; name: string } | null;
}

interface MovementRow {
  id: string;
  movement_type: string;
  quantity_delta: number;
  previous_quantity: number;
  new_quantity: number;
  reason: string;
  created_at: string;
  product: { name: string } | null;
}

export function InventoryManager({
  inventory,
  movements,
}: {
  inventory: InventoryRow[];
  movements: MovementRow[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [deltaMap, setDeltaMap] = useState<Record<string, string>>({});
  const [reasonMap, setReasonMap] = useState<Record<string, string>>({});

  const adjust = async (inventoryId: string, sign: 1 | -1) => {
    const raw = Math.abs(Number(deltaMap[inventoryId] || 0));
    if (!raw) return;
    const res = await fetch('/api/admin/inventory', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inventoryId,
        delta: sign * raw,
        reason: reasonMap[inventoryId] || (sign > 0 ? 'Restock admin' : 'Pengurangan stok'),
      }),
    });
    if (res.ok) {
      showToast('Stok Diperbarui');
      setDeltaMap((prev) => ({ ...prev, [inventoryId]: '' }));
      router.refresh();
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
          Inventory Management
        </h1>
        <p className="text-xs text-[#24201D]/65">
          Pantau stok tersedia, reserved order, ambang batas low-stock, dan riwayat pergerakan stok.
        </p>
      </div>

      <div className="overflow-hidden rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#4A2615]/10 bg-[#FFF8EB]/60 uppercase text-[#4A2615]/70">
              <tr>
                <th className="px-4 py-3">Product / Variant</th>
                <th className="px-4 py-3">On Hand</th>
                <th className="px-4 py-3">Reserved</th>
                <th className="px-4 py-3">Available</th>
                <th className="px-4 py-3">Alert Threshold</th>
                <th className="px-4 py-3">Adjustment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#4A2615]/10">
              {inventory.map((inv) => {
                const available = Math.max(0, inv.stock_quantity - inv.reserved_quantity);
                const isLow = available <= inv.low_stock_threshold;
                return (
                  <tr key={inv.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#4A2615]">{inv.product?.name || '-'}</p>
                      <p className="text-[11px] text-[#24201D]/65">
                        {inv.variant?.name || 'Default'}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-bold">{inv.stock_quantity}</td>
                    <td className="px-4 py-3">{inv.reserved_quantity}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 font-bold ${
                          available === 0
                            ? 'bg-red-100 text-red-700'
                            : isLow
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {available}
                      </span>
                    </td>
                    <td className="px-4 py-3">{inv.low_stock_threshold}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          value={deltaMap[inv.id] || ''}
                          onChange={(e) =>
                            setDeltaMap((p) => ({ ...p, [inv.id]: e.target.value }))
                          }
                          placeholder="Qty"
                          className="w-16 rounded-lg border border-[#4A2615]/15 bg-[#FFF8EB] px-2 py-1"
                        />
                        <input
                          value={reasonMap[inv.id] || ''}
                          onChange={(e) =>
                            setReasonMap((p) => ({ ...p, [inv.id]: e.target.value }))
                          }
                          placeholder="Alasan..."
                          className="w-28 rounded-lg border border-[#4A2615]/15 bg-[#FFF8EB] px-2 py-1"
                        />
                        <button
                          type="button"
                          onClick={() => adjust(inv.id, 1)}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-[#FFFFFF]"
                        >
                          +Tambah
                        </button>
                        <button
                          type="button"
                          onClick={() => adjust(inv.id, -1)}
                          className="rounded-lg bg-[#4A2615] px-2.5 py-1 font-bold text-[#FFF8EB]"
                        >
                          -Kurangi
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6">
        <h2 className="font-display text-xl font-bold text-[#4A2615]">
          Riwayat Pergerakan Stok
        </h2>
        {movements.length === 0 ? (
          <p className="mt-3 text-xs text-[#24201D]/65">Belum ada pergerakan stok tercatat.</p>
        ) : (
          <div className="mt-4 space-y-2 max-h-72 overflow-y-auto text-xs">
            {movements.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FFF8EB]/60 px-4 py-2.5"
              >
                <div>
                  <span className="font-bold text-[#4A2615]">{m.product?.name}</span> •{' '}
                  <span className="uppercase font-mono-code text-[#E97826]">
                    {m.movement_type}
                  </span>{' '}
                  ({m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}) —{' '}
                  {m.reason}
                </div>
                <span className="text-[#24201D]/60">{formatDateTimeID(m.created_at)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
