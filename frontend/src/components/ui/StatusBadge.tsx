
import { getOrderStatus, isOrderStatus, statusToneClasses, type Tone } from '../../lib/status';

interface StatusBadgeProps {
  status: string;
  // New API: explicit variant + status as display text
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  dot?: boolean;
  size?: 'sm' | 'md';
  // Legacy API: label overrides status text
  label?: string;
}

const VARIANT_TONE: Record<NonNullable<StatusBadgeProps['variant']>, Tone> = {
  default: 'neutral',
  success: 'success',
  warning: 'pending',
  danger: 'danger',
  info: 'progress',
  neutral: 'neutral',
};

// Map free-form status strings -> variants (non-order statuses, kept for existing callers)
function resolveVariant(
  status: string,
  explicitVariant?: StatusBadgeProps['variant']
): NonNullable<StatusBadgeProps['variant']> {
  if (explicitVariant) return explicitVariant;
  const s = status.toLowerCase();
  if (s === 'success' || s === 'active' || s === 'in stock' || s === 'available') return 'success';
  if (s === 'warning' || s === 'low stock' || s === 'on task') return 'warning';
  if (s === 'danger' || s === 'inactive' || s === 'out of stock' || s === 'critical' || s === 'critical delivery' || s === 'overdue') return 'danger';
  if (s === 'info') return 'info';
  if (s === 'neutral') return 'neutral';
  return 'default';
}

function resolveTone(status: string, variant?: StatusBadgeProps['variant']): { tone: Tone; orderLabel?: string } {
  if (!variant && isOrderStatus(status)) {
    const info = getOrderStatus(status);
    return { tone: info.tone, orderLabel: info.label };
  }
  return { tone: VARIANT_TONE[resolveVariant(status, variant)] };
}

export function StatusBadge({
  status,
  variant,
  dot = false,
  size = 'md',
  label,
}: StatusBadgeProps) {
  const { tone, orderLabel } = resolveTone(status, variant);
  const c = statusToneClasses[tone];
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';
  const displayText = label ?? orderLabel ?? status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold tracking-wide ${sizeClass} ${c.bg} ${c.text}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.dot}`} />}
      {displayText}
    </span>
  );
}
