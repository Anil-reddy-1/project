import { describe, expect, it } from 'vitest';
import { topProductIds } from './topProducts';

const order = (status: string, items: [string, number][]) => ({
  orderStatus: status,
  items: items.map(([productId, quantity]) => ({ productId, quantity })),
});

describe('topProductIds', () => {
  it('ranks products by total quantity across orders', () => {
    const orders = [order('delivered', [['a', 2], ['b', 10]]), order('pending', [['a', 9], ['c', 1]])];
    expect(topProductIds(orders, 3)).toEqual(['a', 'b', 'c']);
  });

  it('ignores cancelled orders and respects the limit', () => {
    const orders = [order('cancelled', [['x', 100]]), order('delivered', [['a', 1], ['b', 2], ['c', 3]])];
    expect(topProductIds(orders, 2)).toEqual(['c', 'b']);
  });

  it('copes with no history, missing items and bad quantities', () => {
    expect(topProductIds([], 4)).toEqual([]);
    expect(topProductIds([{ orderStatus: 'delivered' }], 4)).toEqual([]);
    expect(topProductIds([order('delivered', [['a', Number.NaN]])], 4)).toEqual(['a']);
  });
});
