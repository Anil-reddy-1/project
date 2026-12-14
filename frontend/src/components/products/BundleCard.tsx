/**
 * BundleCard — the wholesale bundle offer on a product: pack size, bundle price,
 * per-unit price, discount and saving vs buying the same units one by one.
 */

import { Package } from 'lucide-react';
import type { ProductBundle } from '../../types';

interface BundleCardProps {
  bundle: ProductBundle;
  onAdd: () => void | Promise<void>;
  disabled?: boolean;
  /** Number of this bundle already in the cart */
  inCartQuantity?: number;
}

const inr = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export function BundleCard({ bundle, onAdd, disabled = false, inCartQuantity = 0 }: BundleCardProps) {
  const hasDiscount = bundle.discountPercent !== null && bundle.discountPercent > 0;
  const hasMrp = bundle.displayPrice !== null && bundle.displayPrice > bundle.price;
  const hasSaving = bundle.savingsVsRetail !== null && bundle.savingsVsRetail > 0;

  return (
    <div className="relative z-20 rounded-ctl border border-line bg-paper p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
          <Package className="h-4 w-4 text-gold-ink" aria-hidden="true" />
          <span>Pack of {bundle.size}</span>
        </p>
        {hasDiscount && (
          <span className="shrink-0 rounded-full bg-forest px-2 py-0.5 text-[11px] font-semibold text-white">
            {Math.round(bundle.discountPercent as number)}% off
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
        <span className="font-display text-lg font-medium tabular-nums text-ink">{inr(bundle.price)}</span>
        {hasMrp && <s className="text-xs tabular-nums text-ink-3">{inr(bundle.displayPrice as number)}</s>}
      </div>
      <p className="text-xs tabular-nums text-ink-2">{inr(bundle.perUnitPrice)} / unit</p>
      {hasSaving && (
        <p className="mt-1 text-xs font-medium text-[#1B5A3F]">Save {inr(bundle.savingsVsRetail as number)}</p>
      )}

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void onAdd();
          }}
          disabled={disabled}
          className={`h-10 flex-1 rounded-ctl px-3 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 ${
            disabled ? 'cursor-not-allowed bg-sunk text-ink-3' : 'border border-forest bg-surface text-forest hover:bg-forest hover:text-white'
          }`}
        >
          Add pack of {bundle.size}
        </button>
        {inCartQuantity > 0 && <span className="shrink-0 text-xs font-medium text-ink-2">{inCartQuantity} in cart</span>}
      </div>
    </div>
  );
}
