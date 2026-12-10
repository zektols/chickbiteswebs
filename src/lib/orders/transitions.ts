import type { OrderStatus } from '@/lib/types/commerce';

/**
 * Order lifecycle that admins may drive. Payment-related statuses
 * (payment_under_verification, payment_rejected, confirmed via approval)
 * are normally set by the payment flow; admins can still confirm manually
 * once payment is paid.
 */
export const ADMIN_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ['cancelled'],
  payment_under_verification: ['cancelled'],
  payment_rejected: ['cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function canTransition(
  from: OrderStatus,
  to: OrderStatus,
  paymentStatus?: string
): boolean {
  // A paid order that is still waiting can be confirmed manually.
  if (to === 'confirmed' && paymentStatus === 'paid') {
    return ['awaiting_payment', 'payment_under_verification', 'payment_rejected'].includes(from);
  }
  return ADMIN_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export function allowedNextStatuses(from: OrderStatus, paymentStatus?: string): OrderStatus[] {
  const base = [...(ADMIN_ORDER_TRANSITIONS[from] ?? [])];
  if (canTransition(from, 'confirmed', paymentStatus)) base.unshift('confirmed');
  return base;
}
