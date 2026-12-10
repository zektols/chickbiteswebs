'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck } from 'lucide-react';
import { formatDateTimeID } from '@/lib/utils/format';

/**
 * In-app notification center shared by the storefront (customer) and admin.
 * Reads from /api/notifications (customer) or /api/admin/notifications (admin)
 * and polls lightly while the tab is visible.
 */

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  link_url?: string | null;
  related_entity?: string | null;
}

const ADMIN_LINKS: Record<string, string> = {
  orders: '/admin/orders',
  payments: '/admin/payments',
  inventory: '/admin/inventory',
  survey_responses: '/admin/survey',
  customers: '/admin/customers',
};

export function NotificationBell({
  scope,
  className = '',
}: {
  scope: 'customer' | 'admin';
  className?: string;
}) {
  const endpoint = scope === 'admin' ? '/api/admin/notifications' : '/api/notifications';
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      setItems(json.notifications ?? []);
    } catch {
      /* offline or not configured — keep current list */
    } finally {
      setLoaded(true);
    }
  }, [endpoint]);

  useEffect(() => {
    queueMicrotask(load);
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, 60_000);
    return () => window.clearInterval(id);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const unread = items.filter((n) => !n.is_read).length;

  const markRead = async (id?: string) => {
    setItems((prev) => prev.map((n) => (!id || n.id === id ? { ...n, is_read: true } : n)));
    await fetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(id ? { id } : {}),
    }).catch(() => undefined);
  };

  const hrefFor = (n: NotificationItem) =>
    n.link_url || (n.related_entity ? ADMIN_LINKS[n.related_entity] : undefined);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifikasi${unread ? ` (${unread} belum dibaca)` : ''}`}
        aria-expanded={open}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#4A2615]/15 bg-[#FFFFFF]/80 text-[#4A2615] transition hover:border-[#E97826] hover:text-[#E97826]"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E97826] px-1 text-[10px] font-bold text-[#FFFFFF]">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#4A2615]/12 bg-[#FFFFFF] shadow-[0_18px_50px_-20px_rgba(74,38,21,0.45)]"
            role="dialog"
            aria-label="Notifikasi"
          >
            <div className="flex items-center justify-between border-b border-[#4A2615]/10 px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-widest text-[#4A2615]">
                Notifikasi
              </p>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={() => markRead()}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E97826] hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Tandai semua dibaca
                </button>
              )}
            </div>

            <ul className="max-h-96 overflow-y-auto">
              {!loaded ? (
                <li className="px-4 py-6 text-center text-xs text-[#24201D]/55">Memuat…</li>
              ) : items.length === 0 ? (
                <li className="px-4 py-8 text-center text-xs text-[#24201D]/55">
                  {scope === 'customer'
                    ? 'Belum ada notifikasi. Login untuk melihat update pesananmu.'
                    : 'Belum ada notifikasi.'}
                </li>
              ) : (
                items.map((n) => {
                  const href = hrefFor(n);
                  const body = (
                    <>
                      <span className="flex items-start gap-2">
                        {!n.is_read && (
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#E97826]" aria-label="Belum dibaca" />
                        )}
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-[#4A2615]">{n.title}</span>
                          <span className="block text-xs text-[#24201D]/75">{n.message}</span>
                          <span className="mt-1 block text-[10px] text-[#24201D]/45">
                            {formatDateTimeID(n.created_at)}
                          </span>
                        </span>
                      </span>
                    </>
                  );
                  const cls = `block px-4 py-3 border-b border-[#4A2615]/6 transition hover:bg-[#FFF8EB] ${
                    n.is_read ? '' : 'bg-[#FFF8EB]/60'
                  }`;
                  return (
                    <li key={n.id}>
                      {href ? (
                        <Link
                          href={href}
                          className={cls}
                          onClick={() => {
                            markRead(n.id);
                            setOpen(false);
                          }}
                        >
                          {body}
                        </Link>
                      ) : (
                        <button type="button" className={`${cls} w-full text-left`} onClick={() => markRead(n.id)}>
                          {body}
                        </button>
                      )}
                    </li>
                  );
                })
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
