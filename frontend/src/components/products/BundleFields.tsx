/**
 * BundleFields — admin inputs for a product's wholesale bundle (size, price, optional MRP)
 * with a live preview of the buyer-facing numbers and the margin the bundle earns.
 */

import { validateBundleFields, previewBundle, type BundleFormValues } from '../../lib/bundle';

export type BundleFieldsValue = BundleFormValues;

interface BundleFieldsProps {
  value: BundleFieldsValue;
  onChange: (next: BundleFieldsValue) => void;
  sellingPrice?: number | null;
  costPrice?: number | null;
  minimumMarginPercent?: number | null;
  /** Hide the bundle MRP input (when the host form does not round-trip it) */
  showMrp?: boolean;
}

const inr = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const EMPTY: BundleFieldsValue = { bundleSize: '', bundlePrice: '', bundleDisplayPrice: '' };
const inputCls = 'w-full px-3 py-2 border border-line rounded-lg text-sm focus:ring-2 focus:ring-forest/30';

export function BundleFields({ value, onChange, sellingPrice, costPrice, minimumMarginPercent, showMrp = true }: BundleFieldsProps) {
  const set = (key: keyof BundleFieldsValue) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...value, [key]: e.target.value });

  const error = validateBundleFields(value);
  const preview = previewBundle({ ...value, sellingPrice, costPrice, minimumMarginPercent });
  const hasAny = value.bundleSize !== '' || value.bundlePrice !== '' || value.bundleDisplayPrice !== '';

  return (
    <div className="rounded-lg border border-line p-3 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-ink">Wholesale bundle</p>
          <p className="text-xs text-ink-3">Optional. One bundle per product, sold alongside single units.</p>
        </div>
        {hasAny && (
          <button type="button" onClick={() => onChange({ ...EMPTY })} className="text-xs font-medium text-bad hover:underline">
            Remove bundle
          </button>
        )}
      </div>

      <div className={`grid grid-cols-1 gap-3 ${showMrp ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        <div>
          <label htmlFor="bundle-size" className="block text-sm font-medium text-ink mb-1">Bundle size (units)</label>
          <input id="bundle-size" type="number" min={2} step={1} inputMode="numeric" value={value.bundleSize}
            onChange={set('bundleSize')} placeholder="e.g. 3" className={inputCls} />
        </div>
        <div>
          <label htmlFor="bundle-price" className="block text-sm font-medium text-ink mb-1">Bundle price (₹)</label>
          <input id="bundle-price" type="number" min={0} step="0.01" inputMode="decimal" value={value.bundlePrice}
            onChange={set('bundlePrice')} placeholder="e.g. 1768" className={inputCls} />
        </div>
        {showMrp && (
        <div>
          <label htmlFor="bundle-mrp" className="block text-sm font-medium text-ink mb-1">Bundle MRP (₹, optional)</label>
          <input id="bundle-mrp" type="number" min={0} step="0.01" inputMode="decimal" value={value.bundleDisplayPrice}
            onChange={set('bundleDisplayPrice')} placeholder="struck-through price" className={inputCls} />
        </div>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs text-bad">{error}</p>
      )}

      {preview && (
        <div className="rounded-md bg-paper p-2 text-xs space-y-0.5">
          <p className="font-medium text-ink tabular-nums">{inr(preview.perUnitPrice)} / unit</p>
          {preview.discountPercent !== null && preview.discountPercent > 0 && (
            <p className="text-ink-2">{Math.round(preview.discountPercent)}% off the bundle MRP</p>
          )}
          {preview.savingsVsRetail !== null && (
            <p className="font-medium text-ok">Save {inr(preview.savingsVsRetail)} vs buying {preview.size} singles</p>
          )}
          {preview.marginPercent !== null && (
            <p className="text-ink-2">Bundle margin {preview.marginPercent.toFixed(1)}%</p>
          )}
          {preview.dearerThanSingles && (
            <p className="text-bad font-medium">Bundle costs more than buying singles.</p>
          )}
          {preview.belowMarginFloor && (
            <p className="text-bad font-medium">Bundle margin is below the minimum margin.</p>
          )}
        </div>
      )}
    </div>
  );
}
