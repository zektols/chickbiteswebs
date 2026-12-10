export function formatCurrencyIDR(amount: number | null | undefined): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num) || num <= 0) {
    return 'Harga Segera Hadir';
  }
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatExactIDR(amount: number | null | undefined): string {
  const num = Number(amount ?? 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatDateTimeID(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatOrderStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    awaiting_payment: 'Awaiting Payment',
    payment_under_verification: 'Payment Under Verification',
    payment_rejected: 'Payment Rejected',
    confirmed: 'Confirmed',
    preparing: 'Preparing',
    ready: 'Ready for Pickup / On Delivery',
    completed: 'Completed',
    cancelled: 'Cancelled',
  };
  return labels[status] ?? status;
}

export function formatPaymentStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    awaiting_payment: 'Awaiting Payment',
    under_verification: 'Under Verification',
    paid: 'Paid',
    rejected: 'Rejected',
    refunded: 'Refunded',
  };
  return labels[status] ?? status;
}

export function toWhatsAppUrl(phone: string, message?: string): string {
  const cleaned = phone.replace(/[^\d]/g, '');
  const normalized = cleaned.startsWith('0')
    ? `62${cleaned.slice(1)}`
    : cleaned.startsWith('62')
      ? cleaned
      : `62${cleaned}`;
  const base = `https://wa.me/${normalized}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
