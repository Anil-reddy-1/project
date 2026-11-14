import { Minus, Plus } from 'lucide-react';

interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  disabled?: boolean;
  /** md = 44px touch targets (storefront); sm = compact (dense tables). */
  size?: 'sm' | 'md';
  /** Unit label shown after the number, e.g. "bags". */
  unit?: string;
}

/** Forest pill with − qty +. Controlled; clamps every change to [min, max]. */
export function QuantityStepper({
  value,
  min = 0,
  max = Number.POSITIVE_INFINITY,
  onChange,
  disabled = false,
  size = 'md',
  unit,
}: QuantityStepperProps) {
  const safe = Number.isFinite(value) ? value : min;
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const btn = size === 'md' ? 'h-11 w-11' : 'h-8 w-8';
  const base =
    'grid place-items-center rounded-ctl bg-white/15 text-white transition-colors hover:bg-white/25 disabled:opacity-40 disabled:hover:bg-white/15';

  return (
    <div
      role="group"
      aria-label="Quantity"
      className="inline-flex w-full items-center justify-between rounded-ctl bg-forest p-1 text-white"
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        className={`${btn} ${base}`}
        disabled={disabled || safe <= min}
        onClick={() => onChange(clamp(safe - 1))}
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <span className="px-2 font-mono text-sm tabular-nums" aria-live="polite">
        {safe}
        {unit ? ` ${unit}` : ''}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        className={`${btn} ${base}`}
        disabled={disabled || safe >= max}
        onClick={() => onChange(clamp(safe + 1))}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
