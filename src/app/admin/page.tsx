import React from 'react';
import Link from 'next/link';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { OverviewDashboard } from '@/components/admin/OverviewDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const adminUser = await getAuthenticatedAdmin('overview');

  if (!adminUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF8EB] px-4">
        <div className="max-w-md rounded-3xl border border-[#4A2615]/15 bg-[#FFFFFF] p-8 text-center shadow-lg">
          <h1 className="font-display text-2xl font-bold text-[#4A2615]">
            Akses Admin Terbatas
          </h1>
          <p className="mt-2 text-sm text-[#24201D]/75">
            Login dengan akun admin ChickBites yang terdaftar di tabel <code className="font-mono-code">user_roles</code> untuk mengakses dashboard operasional.
          </p>
          <Link
            href="/admin/login"
            className="mt-6 inline-block rounded-full bg-[#4A2615] px-6 py-3 text-xs font-bold uppercase tracking-widest text-[#FFF8EB] hover:bg-[#E97826]"
          >
            Ke Halaman Login Admin
          </Link>
        </div>
      </div>
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return (
      <div className="rounded-3xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-900">
        Lengkapi environment Supabase di <code className="font-mono-code">.env.local</code> untuk mengaktifkan data real-time admin.
      </div>
    );
  }

  const [ordersRes, productsRes, inventoryRes, customersRes, notifRes, logsRes] =
    await Promise.all([
      admin
        .from('orders')
        .select('id, order_number, customer_name, grand_total, payment_status, order_status, created_at, items:order_items(product_name, variant_name, quantity, subtotal)')
        .order('created_at', { ascending: false }),
      admin.from('products').select('id', { count: 'exact', head: true }).eq('status', 'published'),
      admin.from('inventory').select('id, stock_quantity, low_stock_threshold, product:products(name)'),
      admin.from('customers').select('id, created_at', { count: 'exact' }),
      admin.from('admin_notifications').select('*').order('created_at', { ascending: false }).limit(20),
      admin.from('activity_logs').select('id, actor_email, action, entity_type, created_at').order('created_at', { ascending: false }).limit(10),
    ]);

  const lowStockItems = (inventoryRes.data ?? [])
    .filter((i) => i.stock_quantity <= i.low_stock_threshold)
    .map((i) => ({
      ...i,
      product: Array.isArray(i.product) ? i.product[0] ?? null : i.product,
    }));

  return (
    <OverviewDashboard
      orders={ordersRes.data ?? []}
      activeProductsCount={productsRes.count ?? 0}
      lowStockItems={lowStockItems}
      customersCount={customersRes.count ?? 0}
      customers={customersRes.data ?? []}
      notifications={notifRes.data ?? []}
      recentLogs={logsRes.data ?? []}
    />
  );
}
