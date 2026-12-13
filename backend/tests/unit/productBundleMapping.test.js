const { mapProductRow } = require('../../src/models/productModel');

const row = (over = {}) => ({
  id: 'p1',
  sku: 'SKU-1',
  name: 'Glycel',
  quantity: '50',
  unit: 'ltr',
  min_stock: '0',
  max_stock: '100',
  min_order_quantity: '1',
  selling_price: '614.00',
  display_price: '938.00',
  cost_price: '400.00',
  minimum_margin_percent: '40.00',
  status: 'active',
  bundle_size: 3,
  bundle_price: '1768.00',
  bundle_display_price: null,
  ...over,
});

describe('mapProductRow bundle mapping', () => {
  test('buyer view exposes derived bundle values but no margin or cost', () => {
    const p = mapProductRow(row());
    expect(p.bundle).toEqual({
      size: 3,
      price: 1768,
      displayPrice: 2814,
      perUnitPrice: 589.33,
      discountPercent: 37.17,
      savingsVsRetail: 74,
    });
    expect(JSON.stringify(p)).not.toMatch(/marginPercent|belowMarginFloor|costPrice/);
  });

  test('admin view (includeCost) adds margin fields to the bundle', () => {
    const p = mapProductRow(row(), true);
    expect(p.bundle.marginPercent).toBeCloseTo(32.13, 2);
    expect(p.bundle.belowMarginFloor).toBe(true);
  });

  test('product without a bundle maps to bundle: null', () => {
    const p = mapProductRow(row({ bundle_size: null, bundle_price: null }));
    expect(p.bundle).toBeNull();
  });

  test('missing cost gives null margin, never NaN', () => {
    const p = mapProductRow(row({ cost_price: null }), true);
    expect(p.bundle.marginPercent).toBeNull();
    expect(p.bundle.belowMarginFloor).toBe(false);
    expect(JSON.stringify(p)).not.toMatch(/NaN/);
  });
});
