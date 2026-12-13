import { describe, expect, it } from 'vitest';
import { cartLineKey, findCartLine, formatBundleLabel } from './bundle';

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
