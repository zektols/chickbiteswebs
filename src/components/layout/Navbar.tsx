'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { NotificationBell } from './NotificationBell';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  X,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { useCart } from '@/components/providers/CartProvider';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/menu', label: 'Our Menu' },
  { href: '/find-your-match', label: 'Find Your Match' },
  { href: '/about', label: 'About Us' },
];

export function Navbar({
  onOpenSearch,
  transparentHero = false,
}: {
  onOpenSearch: () => void;
  transparentHero?: boolean;
}) {
  const pathname = usePathname();
  const { itemCount, openDrawer, reducedMotion, toggleReducedMotion } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isTransparent = transparentHero && !scrolled;

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${
          isTransparent
            ? 'bg-transparent border-b border-transparent'
            : 'bg-[#FFF8EB]/95 backdrop-blur-md border-b border-[#4A2615]/10 shadow-sm shadow-[#4A2615]/5'
        }`}
      >
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo size="md" showTagline={false} />

          {/* Desktop Navigation */}
          <nav aria-label="Navigasi utama" className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative px-4 py-2 text-sm font-semibold transition-colors rounded-full ${
                    active
                      ? 'text-[#4A2615]'
                      : 'text-[#24201D]/75 hover:text-[#4A2615]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-full bg-[#FFD45D]/55"
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleReducedMotion}
              title={reducedMotion ? 'Mode Animasi Penuh' : 'Mode Kurangi Gerak'}
              className="hidden md:inline-flex items-center gap-1 rounded-full border border-[#4A2615]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#4A2615]/75 hover:bg-[#4A2615]/5"
            >
              <Sparkles className="h-3 w-3 text-[#E97826]" />
              {reducedMotion ? 'Motion Off' : 'Motion'}
            </button>

            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Cari menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#4A2615]/15 bg-[#FFFFFF]/80 text-[#4A2615] transition hover:border-[#E97826] hover:text-[#E97826]"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Buka keranjang belanja"
              className="relative inline-flex h-10 items-center gap-2 rounded-full border border-[#4A2615]/15 bg-[#FFFFFF]/80 px-3.5 text-sm font-semibold text-[#4A2615] transition hover:border-[#E97826] hover:text-[#E97826]"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E97826] px-1.5 text-[11px] font-bold text-[#FFFFFF]">
                {itemCount}
              </span>
            </button>

            <NotificationBell scope="customer" className="hidden sm:block" />

            <Link
              href="/account"
              aria-label="Akun Customer"
              className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#4A2615]/15 bg-[#FFFFFF]/80 text-[#4A2615] transition hover:border-[#E97826] hover:text-[#E97826]"
            >
              <User className="h-4 w-4" />
            </Link>

            <Link
              href="/menu"
              className="hidden md:inline-flex items-center gap-2 rounded-full bg-[#4A2615] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FFF8EB] transition hover:bg-[#E97826]"
            >
              Order Now
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#4A2615]/15 bg-[#FFFFFF]/80 text-[#4A2615] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#24201D]/50 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="fixed right-0 top-0 bottom-0 flex w-80 max-w-[85vw] flex-col justify-between bg-[#FFF8EB] p-6 shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#4A2615]/10 pb-4">
                  <BrandLogo size="sm" />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Tutup menu"
                    className="rounded-full p-2 text-[#4A2615] hover:bg-[#4A2615]/10"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav className="mt-6 flex flex-col gap-2">
                  {NAV_LINKS.map((item) => {
                    const active =
                      item.href === '/'
                        ? pathname === '/'
                        : pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`rounded-2xl px-4 py-3 text-base font-semibold transition ${
                          active
                            ? 'bg-[#4A2615] text-[#FFF8EB]'
                            : 'text-[#4A2615] hover:bg-[#FFD45D]/35'
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                  <Link
                    href="/account"
                    onClick={() => setMobileOpen(false)}
                    className="mt-2 flex items-center gap-2 rounded-2xl border border-[#4A2615]/15 px-4 py-3 text-base font-semibold text-[#4A2615]"
                  >
                    <User className="h-4 w-4" />
                    Customer Account
                  </Link>
                </nav>
              </div>

              <div className="space-y-3 border-t border-[#4A2615]/10 pt-4">
                <button
                  type="button"
                  onClick={toggleReducedMotion}
                  className="w-full rounded-xl border border-[#4A2615]/15 px-4 py-2.5 text-xs font-semibold text-[#4A2615]"
                >
                  {reducedMotion ? 'Aktifkan Animasi Penuh' : 'Aktifkan Mode Reduced Motion'}
                </button>
                <Link
                  href="/menu"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E97826] px-5 py-3.5 text-sm font-bold uppercase tracking-wider text-[#FFFFFF]"
                >
                  Order Now
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
