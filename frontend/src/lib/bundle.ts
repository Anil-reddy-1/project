import type { PurchaseType } from '../types/product.types';

interface CartLineRef {
  product: { id: string };
  purchaseType: PurchaseType;
}

/** Stable identity of a cart line: the same product can be in the cart as units and as bundles. */
export function cartLineKey(item: CartLineRef): string {
  return `${item.product.id}:${item.purchaseType}`;
}

/** "Pack of 3 × 2": bundle size and how many bundles. */
export function formatBundleLabel(size: number, quantity: number): string {
  return `Pack of ${size} × ${quantity}`;
}

/** Find the cart line for a product and purchase type (unit by default). */
export function findCartLine<T extends CartLineRef>(
  items: T[],
  productId: string,
  purchaseType: PurchaseType = 'unit',
): T | undefined {
  return items.find((i) => i.product.id === productId && i.purchaseType === purchaseType);
}

/* ── Admin form helpers (mirror backend/src/utils/bundlePricing.js) ── */

export interface BundleFormValues {
  bundleSize: string;
  bundlePrice: string;
  bundleDisplayPrice: string;
}

export interface BundlePreview {
  size: number;
  price: number;
  perUnitPrice: number;
  discountPercent: number | null;
  savingsVsRetail: number | null;
  marginPercent: number | null;
  belowMarginFloor: boolean;
  dearerThanSingles: boolean;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const filled = (v: string | number | null | undefined) => v !== '' && v !== null && v !== undefined;
const num = (v: string | number | null | undefined): number | null => {
  if (!filled(v)) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Returns a message for the first problem in the bundle fields, or null when they are fine. */
export function validateBundleFields(v: BundleFormValues): string | null {
  const hasSize = filled(v.bundleSize);
  const hasPrice = filled(v.bundlePrice);
  const hasMrp = filled(v.bundleDisplayPrice);
  if (!hasSize && !hasPrice) return hasMrp ? 'Set the bundle size and price first, or clear the bundle MRP.' : null;
  if (hasSize !== hasPrice) return 'Enter both bundle size and bundle price, or neither.';
  const size = num(v.bundleSize);
  if (size === null || !Number.isInteger(size)) return 'Bundle size must be a whole number.';
  if (size < 2) return 'Bundle size must be at least 2.';
  const price = num(v.bundlePrice);
  if (price === null || price <= 0) return 'Bundle price must be greater than 0.';
  if (hasMrp) {
    const mrp = num(v.bundleDisplayPrice);
    if (mrp === null || mrp <= 0) return 'Bundle MRP must be greater than 0.';
  }
  return null;
}

/** Live preview of what buyers will see and what the bundle earns; null until size and price are valid. */
export function previewBundle(
  input: Pick<BundleFormValues, 'bundleSize' | 'bundlePrice'> &
    Partial<BundleFormValues> & {
      sellingPrice?: number | null;
      costPrice?: number | null;
      minimumMarginPercent?: number | null;
    },
): BundlePreview | null {
  const ctx = input;
  const merged: BundleFormValues = {
    bundleSize: input.bundleSize,
    bundlePrice: input.bundlePrice,
    bundleDisplayPrice: input.bundleDisplayPrice ?? '',
  };
  if (!filled(merged.bundleSize) || !filled(merged.bundlePrice)) return null;
  if (validateBundleFields(merged) !== null) return null;
  const size = Number(merged.bundleSize);
  const price = Number(merged.bundlePrice);
  const selling = num(ctx.sellingPrice);
  const cost = num(ctx.costPrice);
  const floor = num(ctx.minimumMarginPercent);
  const mrp = filled(merged.bundleDisplayPrice) ? Number(merged.bundleDisplayPrice) : null;

  const discountPercent = mrp !== null && mrp > 0 ? round2(((mrp - price) / mrp) * 100) : null;
  const saving = selling !== null && selling > 0 ? selling * size - price : null;
  const marginPercent = cost !== null && cost > 0 ? round2(((price - cost * size) / price) * 100) : null;
  return {
    size,
    price,
    perUnitPrice: round2(price / size),
    discountPercent,
    savingsVsRetail: saving !== null && saving > 0 ? round2(saving) : null,
    marginPercent,
    belowMarginFloor: marginPercent !== null && floor !== null && marginPercent < floor,
    dearerThanSingles: saving !== null && saving < 0,
  };
}
