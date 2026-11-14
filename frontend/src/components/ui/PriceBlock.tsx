interface PriceBlockProps {
  price: number;
  mrp?: number;
  unit?: string;
  tierHint?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZES = { sm: 'text-sm', md: 'text-base', lg: 'text-2xl' } as const;

export function formatINR(n: number): string {
  return `₹${Number.isFinite(n) ? n.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '—'}`;
}

/** Mono price, with MRP strike-through and "% off" only when mrp > price. Never prints NaN. */
export function PriceBlock({ price, mrp, unit, tierHint, size = 'md' }: PriceBlockProps) {
  const hasMrp = Number.isFinite(mrp) && Number.isFinite(price) && (mrp as number) > price && price >= 0;
  const off = hasMrp ? Math.round((((mrp as number) - price) / (mrp as number)) * 100) : 0;

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className={`font-mono font-medium tabular-nums text-ink ${SIZES[size]}`}>{formatINR(price)}</span>
        {unit && <span className="text-xs text-ink-2">/ {unit}</span>}
        {hasMrp && (
          <>
            <s className="font-mono text-xs tabular-nums text-ink-3">{formatINR(mrp as number)}</s>
            {off > 0 && <span className="text-xs font-semibold text-ok">{off}% off</span>}
          </>
        )}
      </div>
      {tierHint && (
        <span className="mt-1.5 inline-block rounded-md bg-gold-tint px-2 py-1 text-xs text-ink-2">{tierHint}</span>
      )}
    </div>
  );
}
