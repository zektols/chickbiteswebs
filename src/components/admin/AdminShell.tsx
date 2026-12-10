'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  Boxes,
  CreditCard,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  Package,
  QrCode,
  Settings,
  Shield,
  ShoppingCart,
  Sparkles,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { BrandLogo } from '@/components/brand/BrandLogo';
import type { AdminRole } from '@/lib/types/commerce';
import { ROLE_PERMISSIONS } from '@/lib/auth/roles';

interface NavGroup {
  label: string;
  items: Array<{
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    module: keyof (typeof ROLE_PERMISSIONS)['super_admin'];
  }>;
}

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Operations',
    items: [
      { href: '/admin', label: 'Overview', icon: LayoutDashboard, module: 'overview' },
      { href: '/admin/orders', label: 'Orders', icon: ShoppingCart, module: 'orders' },
      { href: '/admin/payments', label: 'Payments', icon: CreditCard, module: 'payments' },
      { href: '/admin/customers', label: 'Customers', icon: Users, module: 'customers' },
    ],
  },
  {
    label: 'Catalog & Stock',
    items: [
      { href: '/admin/products', label: 'Products', icon: Package, module: 'products' },
      { href: '/admin/categories', label: 'Categories', icon: FolderOpen, module: 'products' },
      { href: '/admin/inventory', label: 'Inventory', icon: Boxes, module: 'inventory' },
      { href: '/admin/media', label: 'Media Library', icon: ImageIcon, module: 'media' },
    ],
  },
  {
    label: 'Marketing & CMS',
    items: [
      { href: '/admin/promotions', label: 'Promotions', icon: Tag, module: 'cms' },
      { href: '/admin/reviews', label: 'Reviews', icon: MessageSquareHeart, module: 'cms' },
      { href: '/admin/survey', label: 'Find Your Match', icon: Sparkles, module: 'survey' },
      { href: '/admin/cms', label: 'Content & Homepage', icon: FileText, module: 'cms' },
    ],
  },
  {
    label: 'System & Governance',
    items: [
      { href: '/admin/settings', label: 'Website & QRIS', icon: QrCode, module: 'settings' },
      { href: '/admin/team', label: 'Team & Access', icon: Shield, module: 'team' },
      { href: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3, module: 'reports' },
      { href: '/admin/logs', label: 'Activity Logs', icon: Activity, module: 'logs' },
    ],
  },
];

export function AdminShell({
  children,
  adminName,
  adminEmail,
  primaryRole,
  roles,
}: {
  children: React.ReactNode;
  adminName: string;
  adminEmail: string;
  primaryRole: AdminRole;
  roles: AdminRole[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const canAccess = (mod: keyof (typeof ROLE_PERMISSIONS)['super_admin']) =>
    roles.some((r) => ROLE_PERMISSIONS[r]?.[mod]);

  const handleLogout = async () => {
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    router.push('/admin/login');
    router.refresh();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#4A2615] text-[#FFF8EB]">
      <div className="overflow-y-auto px-4 py-5 space-y-6">
        <div className="flex items-center justify-between px-2">
          <div>
            <BrandLogo size="sm" darkBackground asLink={false} />
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFD45D]">
              ADMIN PLATFORM
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-[#FFF8EB]/70 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-5">
          {ADMIN_NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((i) => canAccess(i.module));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.label}>
                <p className="px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFF8EB]/45">
                  {group.label}
                </p>
                <div className="mt-1.5 space-y-1">
                  {visibleItems.map((item) => {
                    const active =
                      item.href === '/admin'
                        ? pathname === '/admin'
                        : pathname.startsWith(item.href);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? 'bg-[#FFD45D] text-[#4A2615]'
                            : 'text-[#FFF8EB]/80 hover:bg-[#FFF8EB]/10 hover:text-[#FFFFFF]'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#FFF8EB]/15 p-4 space-y-3">
        <div className="px-2">
          <p className="truncate text-xs font-bold text-[#FFFFFF]">{adminName}</p>
          <p className="truncate text-[11px] text-[#FFF8EB]/65">{adminEmail}</p>
          <span className="mt-1.5 inline-block rounded-full bg-[#E97826] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFFFFF]">
            {primaryRole.replace('_', ' ')}
          </span>
        </div>
        <div className="flex gap-2">
          <Link
            href="/"
            className="flex-1 rounded-xl border border-[#FFF8EB]/20 py-2 text-center text-[11px] font-semibold text-[#FFF8EB] hover:bg-[#FFF8EB]/10"
          >
            Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#FFF8EB]/20 px-3 py-2 text-[11px] font-semibold text-[#FFD45D] hover:bg-[#FFF8EB]/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FFF8EB] text-[#24201D]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{navContent}</aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-[#24201D]/60"
          />
          <aside className="relative z-10 w-64 max-w-[80vw]">{navContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#4A2615]/10 bg-[#FFFFFF]/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu admin"
              className="rounded-lg p-1.5 text-[#4A2615] hover:bg-[#FFF8EB] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="text-xs font-bold uppercase tracking-widest text-[#4A2615]/70">
              CHICKBITES OPERATIONS
            </p>
          </div>
          <div className="flex items-center gap-2">
          <NotificationBell scope="admin" />
          <Link
            href="/admin/settings"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-1.5 text-xs font-semibold text-[#4A2615] hover:border-[#E97826]"
          >
            <Settings className="h-3.5 w-3.5 text-[#E97826]" />
            QRIS & Settings
          </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
