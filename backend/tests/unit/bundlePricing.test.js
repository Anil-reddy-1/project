const {
  validateBundleInput,
  computeBundleMetrics,
  bundleUnits,
} = require('../../src/utils/bundlePricing');
const { ValidationError } = require('../../src/utils/error');

describe('computeBundleMetrics', () => {
  const base = {
    bundleSize: 3,
    bundlePrice: 1768,
    sellingPrice: 614,
    displayPrice: 938,
  };

  test('derives per-unit price, discount and savings for the reference example', () => {
    const m = computeBundleMetrics(base);
    expect(m.size).toBe(3);
    expect(m.price).toBe(1768);
    expect(m.perUnitPrice).toBe(589.33);
    expect(m.savingsVsRetail).toBe(74);
    expect(m.discountPercent).toBeCloseTo(37.17, 2);
  });

  test('explicit bundleDisplayPrice overrides the display x size base', () => {
    const m = computeBundleMetrics({ ...base, bundleDisplayPrice: 2000 });
    expect(m.displayPrice).toBe(2000);
    expect(m.discountPercent).toBeCloseTo(11.6, 1);
  });

  test('returns null when no bundle is set', () => {
    expect(computeBundleMetrics({ sellingPrice: 614 })).toBeNull();
    expect(computeBundleMetrics({ bundleSize: null, bundlePrice: null })).toBeNull();
  });

  test('savingsVsRetail is null when the bundle costs more than buying singles', () => {
    expect(computeBundleMetrics({ ...base, bundlePrice: 1842 }).savingsVsRetail).toBeNull();
    expect(computeBundleMetrics({ ...base, bundlePrice: 2000 }).savingsVsRetail).toBeNull();
  });

  test('missing cost gives null margin and no floor alert, never NaN', () => {
    const m = computeBundleMetrics({ ...base, minimumMarginPercent: 40 });
    expect(m.marginPercent).toBeNull();
    expect(m.belowMarginFloor).toBe(false);
  });

  test('flags a bundle whose margin is under the floor', () => {
    const m = computeBundleMetrics({ ...base, costPrice: 400, minimumMarginPercent: 40 });
    expect(m.marginPercent).toBeCloseTo(32.13, 2);
    expect(m.belowMarginFloor).toBe(true);
  });

  test('does not flag a bundle at or above the floor', () => {
    const m = computeBundleMetrics({ ...base, costPrice: 400, minimumMarginPercent: 30 });
    expect(m.belowMarginFloor).toBe(false);
  });
});

describe('validateBundleInput', () => {
  test.each([
    [{ bundleSize: 1, bundlePrice: 10 }],
    [{ bundleSize: 3 }],
    [{ bundlePrice: 10 }],
    [{ bundleSize: 3, bundlePrice: -1 }],
    [{ bundleSize: 3, bundlePrice: 0 }],
    [{ bundleSize: 2.5, bundlePrice: 10 }],
    [{ bundleDisplayPrice: 50 }],
    [{ bundleSize: 3, bundlePrice: 10, bundleDisplayPrice: -5 }],
  ])('rejects %j', (input) => {
    expect(() => validateBundleInput(input)).toThrow(ValidationError);
  });

  test.each([
    [{}],
    [{ bundleSize: null, bundlePrice: null }],
    [{ bundleSize: 2, bundlePrice: 10 }],
    [{ bundleSize: 3, bundlePrice: 1768, bundleDisplayPrice: 2814 }],
  ])('accepts %j', (input) => {
    expect(() => validateBundleInput(input)).not.toThrow();
  });
});

describe('bundleUnits', () => {
  test('multiplies bundles by bundle size', () => {
    expect(bundleUnits(2, 5)).toBe(10);
  });
});
