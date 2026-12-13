import { describe, expect, it } from 'vitest';
import { calculateStockStats } from './StockWarning';

const line = (o: Record<string, unknown> = {}, product: Record<string, unknown> = {}) => ({
  quantity: 1,
  purchaseType: 'unit',
  bundleUnavailable: false,
  product: { stockStatus: 'healthy', availableQuantity: 100, minOrderQuantity: 4, ...product },
  ...o,
});

describe('calculateStockStats with bundle lines', () => {
  it('counts an MOQ violation for a unit line but not for a bundle line', () => {
    expect(calculateStockStats([line()]).moqViolationCount).toBe(1);
    expect(calculateStockStats([line({ purchaseType: 'bundle' })]).moqViolationCount).toBe(0);
  });

  it('counts an unavailable bundle as a stock issue that blocks checkout', () => {
    const stats = calculateStockStats([line({ purchaseType: 'bundle', bundleUnavailable: true })]);
    expect(stats.unavailableBundleCount).toBe(1);
    expect(stats.hasStockIssues).toBe(true);
  });

  it('is unchanged for plain unit lines', () => {
    const stats = calculateStockStats([line({ quantity: 5 })]);
    expect(stats.unavailableBundleCount).toBe(0);
    expect(stats.hasStockIssues).toBe(false);
    expect(stats.moqViolationCount).toBe(0);
  });
});
