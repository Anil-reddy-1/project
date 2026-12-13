import { describe, expect, it } from 'vitest';
import { calculateInvoice, checkMOQViolations } from './cartCalculations';
import type { CartItem } from '../types/cart.types';

type Overrides = Partial<Omit<CartItem, 'product'>> & { product?: Partial<CartItem['product']> };

const item = (o: Overrides = {}): CartItem => {
  const { product, ...rest } = o;
  return {
    cartItemId: 'c1',
    quantity: 1,
    purchaseType: 'unit',
    unitsRequired: 1,
    linePrice: 614,
    bundleUnavailable: false,
    addedAt: '',
    updatedAt: '',
    product: {
      id: 'p1', sku: 'S', name: 'Glycel', categoryTags: [], quantity: 100, unit: 'ltr', minStock: 0,
      minOrderQuantity: 2, price: 614, sellingPrice: 614, displayPrice: 938, status: 'active', images: [],
      availableQuantity: 100, stockStatus: 'healthy', hasStockIssue: false, createdAt: '', updatedAt: '',
      ...product,
    },
    ...rest,
  } as CartItem;
};

const bundle = { size: 3, price: 1768, displayPrice: 2814, perUnitPrice: 589.33, discountPercent: 37.17, savingsVsRetail: 74 };

describe('calculateInvoice with bundle lines', () => {
  it('uses linePrice x quantity for the subtotal', () => {
    const lines = [
      item({ quantity: 2 }),
      item({ cartItemId: 'c2', purchaseType: 'bundle', quantity: 2, linePrice: 1768, unitsRequired: 6, product: { bundle } }),
    ];
    expect(calculateInvoice(lines).subtotal).toBe(2 * 614 + 2 * 1768);
  });

  it('does not raise an MOQ violation for a bundle line below the product MOQ, but does for the unit line', () => {
    const bundleLine = item({ purchaseType: 'bundle', quantity: 1, linePrice: 1768, unitsRequired: 3, product: { bundle } });
    const unitLine = item({ quantity: 1 });
    expect(checkMOQViolations([bundleLine])).toEqual([]);
    expect(checkMOQViolations([unitLine])).toHaveLength(1);
  });

  it('counts bundle savings against retail in totalSavings (per bundle x quantity)', () => {
    const bundleLine = item({ purchaseType: 'bundle', quantity: 2, linePrice: 1768, unitsRequired: 6, product: { bundle } });
    expect(calculateInvoice([bundleLine]).totalSavings).toBe(2 * 74);
  });

  it('a bundle with no savings contributes 0 savings, never negative', () => {
    const dear = { ...bundle, price: 2000, savingsVsRetail: null };
    const bundleLine = item({ purchaseType: 'bundle', quantity: 1, linePrice: 2000, unitsRequired: 3, product: { bundle: dear } });
    expect(calculateInvoice([bundleLine]).totalSavings).toBe(0);
  });

  it('unit-only carts keep the old behaviour (savings vs MRP, MOQ applies)', () => {
    const inv = calculateInvoice([item({ quantity: 1 })]);
    expect(inv.totalSavings).toBe(938 - 614);
    expect(inv.hasMOQViolations).toBe(true);
  });
});
