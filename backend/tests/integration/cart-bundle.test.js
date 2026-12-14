const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/config/db');
const { createTestUser, cleanupTestUsers } = require('../helpers/testAuth');

describe('Cart: bundle lines', () => {
  const stamp = Date.now();
  let buyerToken;
  let buyerId;
  let bundled; // stock 10, bundle of 5 @ 450, unit 100
  let plain; // no bundle

  const auth = (r) => r.set('Authorization', `Bearer ${buyerToken}`);
  const add = (productId, quantity, purchaseType) =>
    auth(request(app).post('/api/cart')).send({ productId, quantity, ...(purchaseType ? { purchaseType } : {}) });
  const cart = async () => (await auth(request(app).get('/api/cart'))).body.data.items;
  const mkProduct = async (sku, withBundle) => {
    const r = await pool.query(
      `INSERT INTO products (sku, name, quantity, unit, price, selling_price, display_price, status, min_order_quantity, bundle_size, bundle_price)
       VALUES ($1, $2, 10, 'unit', 100, 100, 150, 'active', 2, $3, $4) RETURNING id`,
      [sku, sku, withBundle ? 5 : null, withBundle ? 450 : null]
    );
    return r.rows[0].id;
  };

  beforeAll(async () => {
    const buyer = await createTestUser({ email: `cb-${stamp}@test.com`, name: 'Cart Buyer', role: 'buyer' });
    buyerToken = buyer.token;
    buyerId = buyer.user.id;
    bundled = await mkProduct(`CB-B-${stamp}`, true);
    plain = await mkProduct(`CB-P-${stamp}`, false);
  });

  beforeEach(async () => {
    await pool.query('DELETE FROM cart_items WHERE user_id = $1', [buyerId]);
    await pool.query('UPDATE products SET bundle_size = 5, bundle_price = 450, quantity = 10 WHERE id = $1', [bundled]);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM cart_items WHERE user_id = $1', [buyerId]);
    await pool.query('DELETE FROM products WHERE id = ANY($1)', [[bundled, plain]]);
    await cleanupTestUsers([buyerId]);
    await pool.end();
  });

  test('same product as unit and as bundle makes two separate rows; adding a bundle twice increments one row', async () => {
    expect((await add(bundled, 2)).status).toBe(201);
    expect((await add(bundled, 1, 'bundle')).status).toBe(201);
    expect((await add(bundled, 1, 'bundle')).status).toBe(201);
    const { rows } = await pool.query(
      'SELECT purchase_type, quantity FROM cart_items WHERE user_id = $1 ORDER BY purchase_type',
      [buyerId]
    );
    expect(rows).toEqual([
      { purchase_type: 'bundle', quantity: 2 },
      { purchase_type: 'unit', quantity: 2 },
    ]);
  });

  test('cart line for a bundle reports units required, line price and the bundle view', async () => {
    await add(bundled, 2, 'bundle');
    const [line] = await cart();
    expect(line.purchaseType).toBe('bundle');
    expect(line.unitsRequired).toBe(10);
    expect(line.linePrice).toBe(450);
    expect(line.bundleUnavailable).toBe(false);
    expect(line.product.bundle.size).toBe(5);
    expect(line.product.hasStockIssue).toBe(false);
    expect(JSON.stringify(line)).not.toMatch(/costPrice|marginPercent/);
  });

  test('unit line reports unitsRequired = quantity and linePrice = selling price', async () => {
    await add(bundled, 3);
    const [line] = await cart();
    expect(line.purchaseType).toBe('unit');
    expect(line.unitsRequired).toBe(3);
    expect(line.linePrice).toBe(100);
  });

  test('stock is summed across unit and bundle lines of the same product (6 units + 1 bundle of 5 > 10 in stock)', async () => {
    await add(bundled, 6);
    await add(bundled, 1, 'bundle');
    const lines = await cart();
    expect(lines).toHaveLength(2);
    expect(lines.every((l) => l.product.hasStockIssue === true)).toBe(true);
    expect(lines.every((l) => l.product.stockStatus === 'insufficient')).toBe(true);
  });

  test('no stock issue when the combined units fit (5 units + 1 bundle of 5 = 10)', async () => {
    await add(bundled, 5);
    await add(bundled, 1, 'bundle');
    const lines = await cart();
    expect(lines.every((l) => l.product.hasStockIssue === false)).toBe(true);
  });

  test('bundle removed by admin after adding: line is flagged bundleUnavailable', async () => {
    await add(bundled, 1, 'bundle');
    await pool.query('UPDATE products SET bundle_size = NULL, bundle_price = NULL WHERE id = $1', [bundled]);
    const [line] = await cart();
    expect(line.bundleUnavailable).toBe(true);
    expect(line.product.hasStockIssue).toBe(true);
    expect(line.unitsRequired).toBe(0);
  });

  test('bundle size changed by admin after adding: line is flagged unavailable and blocks checkout; price-only change is charged at the current price', async () => {
    await add(bundled, 1, 'bundle');
    await pool.query('UPDATE products SET bundle_price = 400 WHERE id = $1', [bundled]);
    let [line] = await cart();
    expect(line.bundleUnavailable).toBe(false);
    expect(line.linePrice).toBe(400);
    await pool.query('UPDATE products SET bundle_size = 10, bundle_price = 800 WHERE id = $1', [bundled]);
    [line] = await cart();
    expect(line.bundleUnavailable).toBe(true);
    expect(line.unitsRequired).toBe(0);
  });

  test('adding to an existing bundle line keeps the pack size the buyer first saw', async () => {
    await add(bundled, 1, 'bundle');
    await pool.query('UPDATE products SET bundle_size = 10, bundle_price = 800 WHERE id = $1', [bundled]);
    await add(bundled, 1, 'bundle');
    const { rows } = await pool.query(
      "SELECT bundle_size_at_add FROM cart_items WHERE user_id = $1 AND purchase_type = 'bundle'",
      [buyerId]
    );
    expect(rows[0].bundle_size_at_add).toBe(5);
    const [line] = await cart();
    expect(line.bundleUnavailable).toBe(true);
  });

  test('adding a bundle to a product without one is rejected with 400', async () => {
    const res = await add(plain, 1, 'bundle');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/no bundle/i);
  });

  test('an unknown purchaseType is rejected with 400', async () => {
    expect((await add(bundled, 1, 'pallet')).status).toBe(400);
  });

  test('update and delete target only the requested purchase type', async () => {
    await add(bundled, 2);
    await add(bundled, 2, 'bundle');
    const put = await auth(request(app).put(`/api/cart/${bundled}`)).send({ quantity: 4, purchaseType: 'bundle' });
    expect(put.status).toBe(200);
    let { rows } = await pool.query(
      'SELECT purchase_type, quantity FROM cart_items WHERE user_id = $1 ORDER BY purchase_type',
      [buyerId]
    );
    expect(rows).toEqual([
      { purchase_type: 'bundle', quantity: 4 },
      { purchase_type: 'unit', quantity: 2 },
    ]);
    const del = await auth(request(app).delete(`/api/cart/${bundled}?purchaseType=bundle`));
    expect(del.status).toBe(200);
    ({ rows } = await pool.query('SELECT purchase_type FROM cart_items WHERE user_id = $1', [buyerId]));
    expect(rows).toEqual([{ purchase_type: 'unit' }]);
  });

  test('a bundle line cannot be saved for later (400) and stays in the cart', async () => {
    await add(bundled, 1, 'bundle');
    const res = await auth(request(app).post(`/api/cart/save-for-later/${bundled}?purchaseType=bundle`));
    expect(res.status).toBe(400);
    expect(await cart()).toHaveLength(1);
  });

  test('min_order_quantity does not make a bundle line a stock issue; unit lines unchanged', async () => {
    await add(bundled, 1, 'bundle'); // MOQ is 2 for units, bundle of 1 is fine
    const [line] = await cart();
    expect(line.product.minOrderQuantity).toBe(2);
    expect(line.product.hasStockIssue).toBe(false);
  });
});
