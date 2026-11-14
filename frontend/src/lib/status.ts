/**
 * Canonical status mapping. Backend order statuses are authoritative:
 * pending, confirmed, preparing, packed, assigned, in_transit, delivered,
 * completed, cancelled. Unknown values fall back to a neutral badge.
 */
export type Tone = 'pending' | 'progress' | 'transit' | 'success' | 'danger' | 'neutral';

export const TIMELINE_STEPS = ['Placed', 'Packed', 'Out for delivery', 'Delivered'] as const;

export interface OrderStatusInfo {
  key: string;
  label: string;
  tone: Tone;
  /**
   * Index into TIMELINE_STEPS of the step now in progress (earlier steps are done), or null when no
   * timeline position applies. Pending/confirmed/preparing -> Packed in progress; packed/assigned/
   * in_transit -> Out for delivery in progress; delivered/completed -> all done.
   */
  step: 0 | 1 | 2 | 3 | null;
}

/** Each pair is >= 4.5:1 (text on bg). */
export const statusToneClasses: Record<Tone, { bg: string; text: string; dot: string }> = {
  pending: { bg: 'bg-[#FBEFD5]', text: 'text-[#7A4E0C]', dot: 'bg-[#935F10]' },
  progress: { bg: 'bg-[#E3ECF3]', text: 'text-[#2F5675]', dot: 'bg-[#3E6A8A]' },
  transit: { bg: 'bg-gold-tint', text: 'text-[#6F4E14]', dot: 'bg-gold' },
  success: { bg: 'bg-[#E3F1EA]', text: 'text-[#1B5A3F]', dot: 'bg-ok' },
  danger: { bg: 'bg-[#F6E1DC]', text: 'text-[#8F2F22]', dot: 'bg-bad' },
  neutral: { bg: 'bg-sunk', text: 'text-ink-2', dot: 'bg-ink-3' },
};

const ORDER_STATUSES: Record<string, Omit<OrderStatusInfo, 'key'>> = {
  pending: { label: 'Pending', tone: 'pending', step: 1 },
  confirmed: { label: 'Confirmed', tone: 'progress', step: 1 },
  preparing: { label: 'Preparing', tone: 'progress', step: 1 },
  packed: { label: 'Packed', tone: 'progress', step: 2 },
  assigned: { label: 'Assigned', tone: 'transit', step: 2 },
  in_transit: { label: 'Out for delivery', tone: 'transit', step: 2 },
  delivered: { label: 'Delivered', tone: 'success', step: 3 },
  completed: { label: 'Completed', tone: 'success', step: 3 },
  cancelled: { label: 'Cancelled', tone: 'danger', step: null },
};

export function isOrderStatus(status: string): boolean {
  return Object.prototype.hasOwnProperty.call(ORDER_STATUSES, normalize(status));
}

function normalize(status: string): string {
  return String(status ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
}

function titleCase(s: string): string {
  return s
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getOrderStatus(status: string): OrderStatusInfo {
  const key = normalize(status);
  const known = Object.prototype.hasOwnProperty.call(ORDER_STATUSES, key) ? ORDER_STATUSES[key] : null;
  if (known) return { key, ...known };
  return { key, label: key ? titleCase(key) : 'Unknown', tone: 'neutral', step: null };
}

/** Resolves legacy status colour names to token classes (Tailwind cannot see `bg-${name}-100`). */
export function colorClasses(color: string): {
  bg: string;
  text: string;
  variant: 'neutral' | 'warning' | 'info' | 'success' | 'danger';
} {
  switch (color) {
    case 'yellow':
    case 'amber':
    case 'orange':
      return { bg: 'bg-[#FBEFD5]', text: 'text-low', variant: 'warning' };
    case 'blue':
      return { bg: 'bg-forest-tint', text: 'text-forest', variant: 'info' };
    case 'purple':
    case 'violet':
      return { bg: 'bg-[#E3ECF3]', text: 'text-info', variant: 'info' };
    case 'green':
    case 'emerald':
      return { bg: 'bg-[#E3F1EA]', text: 'text-ok', variant: 'success' };
    case 'red':
      return { bg: 'bg-[#F6E1DC]', text: 'text-bad', variant: 'danger' };
    default:
      return { bg: 'bg-sunk', text: 'text-ink-2', variant: 'neutral' };
  }
}

/** Badge variant (existing Badge component) for a legacy status colour name. */
export function statusBadgeVariant(color: string): 'warning' | 'success' | 'danger' | 'secondary' {
  const v = colorClasses(color).variant;
  return v === 'warning' || v === 'success' || v === 'danger' ? v : 'secondary';
}
