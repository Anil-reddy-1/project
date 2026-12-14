const {
  validateBundleInput,
  computeBundleMetrics,
  bundleUnits,
  resolveBundleUpdate,
  toBundleView,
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

describe('resolveBundleUpdate', () => {
  const current = { bundleSize: 3, bundlePrice: 1768, bundleDisplayPrice: null };

  test('reports unchanged when no bundle key is present', () => {
    const r = resolveBundleUpdate(current, { sellingPrice: 10 });
    expect(r.changed).toBe(false);
    expect(r).toMatchObject(current);
  });

  test('a partial update (price only) keeps the existing size', () => {
    const r = resolveBundleUpdate(current, { bundlePrice: '1700' });
    expect(r).toEqual({ changed: true, bundleSize: 3, bundlePrice: 1700, bundleDisplayPrice: null });
  });

  test('clearing size and price clears the bundle and its display price', () => {
    const r = resolveBundleUpdate(
      { bundleSize: 3, bundlePrice: 1768, bundleDisplayPrice: 2000 },
      { bundleSize: null, bundlePrice: null }
    );
    expect(r).toEqual({ changed: true, bundleSize: null, bundlePrice: null, bundleDisplayPrice: null });
  });

  test('treats empty strings as null', () => {
    const r = resolveBundleUpdate(current, { bundleSize: '', bundlePrice: '' });
    expect(r.bundleSize).toBeNull();
    expect(r.bundlePrice).toBeNull();
  });

  test('clearing only the size leaves a half-set bundle and is rejected', () => {
    expect(() => resolveBundleUpdate(current, { bundleSize: null })).toThrow(ValidationError);
  });

  test('setting a bundle on a product that has none needs both fields', () => {
    const none = { bundleSize: null, bundlePrice: null, bundleDisplayPrice: null };
    expect(() => resolveBundleUpdate(none, { bundleSize: 4 })).toThrow(ValidationError);
    expect(resolveBundleUpdate(none, { bundleSize: 4, bundlePrice: 99 })).toMatchObject({
      changed: true,
      bundleSize: 4,
      bundlePrice: 99,
    });
  });

  test('rejects size 1 even when merged with existing values', () => {
    expect(() => resolveBundleUpdate(current, { bundleSize: 1 })).toThrow(ValidationError);
  });
});

describe('toBundleView', () => {
  const metrics = computeBundleMetrics({
    bundleSize: 3, bundlePrice: 1768, sellingPrice: 614, displayPrice: 938, costPrice: 400, minimumMarginPercent: 40,
  });

  test('buyer view has no margin fields', () => {
    const v = toBundleView(metrics, false);
    expect(v).toEqual({
      size: 3, price: 1768, displayPrice: 2814, perUnitPrice: 589.33, discountPercent: 37.17, savingsVsRetail: 74,
    });
  });

  test('admin view adds margin fields', () => {
    const v = toBundleView(metrics, true);
    expect(v.marginPercent).toBeCloseTo(32.13, 2);
    expect(v.belowMarginFloor).toBe(true);
  });

  test('null metrics give null', () => {
    expect(toBundleView(null, true)).toBeNull();
  });
});
