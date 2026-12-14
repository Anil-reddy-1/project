import { describe, expect, it } from 'vitest';
import { cartLineKey, findCartLine, formatBundleLabel, previewBundle, validateBundleFields } from './bundle';

const line = (id: string, purchaseType: 'unit' | 'bundle') => ({ product: { id }, purchaseType });

describe('cartLineKey', () => {
  it('differs for the unit and bundle line of the same product', () => {
    expect(cartLineKey(line('p1', 'unit'))).not.toBe(cartLineKey(line('p1', 'bundle')));
    expect(cartLineKey(line('p1', 'bundle'))).toBe('p1:bundle');
  });
});

describe('formatBundleLabel', () => {
  it('formats size and quantity', () => {
    expect(formatBundleLabel(3, 2)).toBe('Pack of 3 × 2');
  });
});

describe('findCartLine', () => {
  const items = [line('p1', 'bundle'), line('p1', 'unit'), line('p2', 'unit')];

  it('finds the unit line by default, not the bundle line', () => {
    expect(findCartLine(items, 'p1')?.purchaseType).toBe('unit');
  });

  it('finds the bundle line when asked', () => {
    expect(findCartLine(items, 'p1', 'bundle')?.purchaseType).toBe('bundle');
  });

  it('returns undefined when that line is not in the cart', () => {
    expect(findCartLine(items, 'p2', 'bundle')).toBeUndefined();
  });
});

describe('previewBundle', () => {
  it('computes per-unit, saving and margin from admin form values', () => {
    const p = previewBundle({ bundleSize: '3', bundlePrice: '1768', sellingPrice: 614, costPrice: 400 });
    expect(p).not.toBeNull();
    expect(p!.perUnitPrice).toBeCloseTo(589.33, 2);
    expect(p!.savingsVsRetail).toBe(74);
    expect(p!.marginPercent).toBeCloseTo(32.13, 2);
    expect(p!.dearerThanSingles).toBe(false);
  });

  it('flags a bundle dearer than buying singles and has no saving', () => {
    const p = previewBundle({ bundleSize: '3', bundlePrice: '2000', sellingPrice: 614 });
    expect(p!.dearerThanSingles).toBe(true);
    expect(p!.savingsVsRetail).toBeNull();
  });

  it('has no margin without cost and flags the margin floor when set', () => {
    expect(previewBundle({ bundleSize: '3', bundlePrice: '1768', sellingPrice: 614 })!.marginPercent).toBeNull();
    const low = previewBundle({ bundleSize: '3', bundlePrice: '1768', costPrice: 540, minimumMarginPercent: 40 });
    expect(low!.belowMarginFloor).toBe(true);
  });

  it('returns null until size and price are both valid', () => {
    expect(previewBundle({ bundleSize: '3', bundlePrice: '' })).toBeNull();
    expect(previewBundle({ bundleSize: '1', bundlePrice: '100' })).toBeNull();
    expect(previewBundle({ bundleSize: 'abc', bundlePrice: '100' })).toBeNull();
  });
});

describe('validateBundleFields', () => {
  it('accepts all-empty and fully valid input', () => {
    expect(validateBundleFields({ bundleSize: '', bundlePrice: '', bundleDisplayPrice: '' })).toBeNull();
    expect(validateBundleFields({ bundleSize: '3', bundlePrice: '1768', bundleDisplayPrice: '' })).toBeNull();
  });

  it('rejects one of size/price without the other, size under 2, non-integer size', () => {
    expect(validateBundleFields({ bundleSize: '3', bundlePrice: '', bundleDisplayPrice: '' })).toMatch(/both/i);
    expect(validateBundleFields({ bundleSize: '', bundlePrice: '100', bundleDisplayPrice: '' })).toMatch(/both/i);
    expect(validateBundleFields({ bundleSize: '1', bundlePrice: '100', bundleDisplayPrice: '' })).toMatch(/at least 2/i);
    expect(validateBundleFields({ bundleSize: '2.5', bundlePrice: '100', bundleDisplayPrice: '' })).toMatch(/whole/i);
  });

  it('rejects a bundle MRP without a bundle and non-positive prices', () => {
    expect(validateBundleFields({ bundleSize: '', bundlePrice: '', bundleDisplayPrice: '500' })).toMatch(/size and price/i);
    expect(validateBundleFields({ bundleSize: '3', bundlePrice: '0', bundleDisplayPrice: '' })).toMatch(/greater than 0/i);
  });
});
