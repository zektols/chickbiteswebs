'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { CartItem } from '@/lib/types/commerce';
import { createClient } from '@/lib/supabase/client';
import { useToast } from './ToastProvider';

const STORAGE_KEY = 'chickbites_cart_v1';

interface CartContextValue {
  items: CartItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, 'key'>) => Promise<void>;
  updateQuantity: (key: string, quantity: number) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
  clearCart: () => Promise<void>;
  itemCount: number;
  subtotal: number;
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const { showToast } = useToast();

  // Load local cart + sync with server DB cart if authenticated
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setItems(parsed);
        }
        const prefMotion = localStorage.getItem('chickbites_reduced_motion');
        const osReduced =
          prefMotion === null &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (prefMotion === 'true' || osReduced) {
          setReducedMotion(true);
          document.documentElement.classList.add('reduced-motion');
        }
      } catch {
        // Ignore storage errors
      }
    });

    const syncServerCart = async () => {
      const supabase = createClient();
      if (!supabase) return;
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      try {
        const res = await fetch('/api/cart', { cache: 'no-store' });
        if (!res.ok) return;
        const json = await res.json();
        if (Array.isArray(json.items) && json.items.length > 0) {
          setItems(json.items);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(json.items));
        }
      } catch {
        // Keep local cart if sync fails
      }
    };

    syncServerCart();
  }, []);

  const persistLocal = useCallback((next: CartItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const syncRemote = useCallback(async (next: CartItem[]) => {
    const supabase = createClient();
    if (!supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    try {
      await fetch('/api/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: next.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
    } catch {
      // Non-blocking
    }
  }, []);

  const addItem = useCallback(
    async (incoming: Omit<CartItem, 'key'>) => {
      const key = `${incoming.productId}::${incoming.variantId ?? 'default'}`;
      let updated: CartItem[] = [];
      setItems((prev) => {
        const existing = prev.find((p) => p.key === key);
        if (existing) {
          updated = prev.map((p) =>
            p.key === key
              ? {
                  ...p,
                  quantity: Math.min(p.maxStock || 99, p.quantity + incoming.quantity),
                }
              : p
          );
        } else {
          updated = [...prev, { ...incoming, key }];
        }
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
      await syncRemote(updated);
      showToast('Ditambahkan ke Keranjang', `${incoming.productName} (${incoming.variantName})`);
      setIsDrawerOpen(true);
    },
    [showToast, syncRemote]
  );

  const updateQuantity = useCallback(
    async (key: string, quantity: number) => {
      const next =
        quantity <= 0
          ? items.filter((i) => i.key !== key)
          : items.map((i) =>
              i.key === key
                ? { ...i, quantity: Math.min(i.maxStock || 99, quantity) }
                : i
            );
      persistLocal(next);
      await syncRemote(next);
    },
    [items, persistLocal, syncRemote]
  );

  const removeItem = useCallback(
    async (key: string) => {
      const next = items.filter((i) => i.key !== key);
      persistLocal(next);
      await syncRemote(next);
    },
    [items, persistLocal, syncRemote]
  );

  const clearCart = useCallback(async () => {
    persistLocal([]);
    await syncRemote([]);
  }, [persistLocal, syncRemote]);

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('chickbites_reduced_motion', String(next));
      } catch {
        // ignore
      }
      if (next) {
        document.documentElement.classList.add('reduced-motion');
      } else {
        document.documentElement.classList.remove('reduced-motion');
      }
      return next;
    });
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        itemCount,
        subtotal,
        reducedMotion,
        toggleReducedMotion,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
