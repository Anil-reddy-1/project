const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/config/db');
const { createTestUser, cleanupTestUsers } = require('../helpers/testAuth');

describe('Bundle pricing: admin API', () => {
  let adminToken;
  let buyerToken;
  let productId;
  let userIds = [];
  const stamp = Date.now();

  const put = (body, token = adminToken) =>
    request(app).put(`/api/pricing/${productId}`).set('Authorization', `Bearer ${token}`).send(body);
  const getProduct = (token = buyerToken) =>
    request(app).get(`/api/products/${productId}`).set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    const admin = await createTestUser({ email: `bp-admin-${stamp}@test.com`, name: 'BP Admin', role: 'admin' });
    const buyer = await createTestUser({ email: `bp-buyer-${stamp}@test.com`, name: 'BP Buyer', role: 'buyer' });
    adminToken = admin.token;
    buyerToken = buyer.token;
    userIds = [admin.user.id, buyer.user.id];
    const p = await pool.query(
      `INSERT INTO products (sku, name, quantity, unit, price, selling_price, display_price, cost_price, status)
       VALUES ($1, 'Bundle API product', 100, 'ltr', 614, 614, 938, 400, 'active') RETURNING id`,
      [`BP-${stamp}`]
    );
    productId = p.rows[0].id;
  });

  afterAll(async () => {
    await pool.query('DELETE FROM price_history WHERE product_id = $1', [productId]);
    await pool.query('DELETE FROM products WHERE id = $1', [productId]);
    await cleanupTestUsers(userIds);
    await pool.end();
  });

  test('admin sets a bundle and buyers see derived values without cost', async () => {
    const res = await put({ bundleSize: 3, bundlePrice: 1768 });
    expect(res.status).toBe(200);

    const view = await getProduct();
    expect(view.status).toBe(200);
    const product = view.body.data.product || view.body.data;
    expect(product.bundle.perUnitPrice).toBe(589.33);
    expect(product.bundle.size).toBe(3);
    expect(JSON.stringify(view.body)).not.toMatch(/costPrice|marginPercent/);
  });

  test('records price history for the bundle change', async () => {
    const { rows } = await pool.query(
      'SELECT new_bundle_price, new_bundle_size FROM price_history WHERE product_id = $1 AND new_bundle_price IS NOT NULL',
      [productId]
    );
    expect(rows.length).toBeGreaterThan(0);
    expect(parseFloat(rows[0].new_bundle_price)).toBe(1768);
    expect(rows[0].new_bundle_size).toBe(3);
  });

  test.each([
    [{ bundleSize: 1, bundlePrice: 10 }],
    [{ bundleSize: 3, bundlePrice: -1 }],
    [{ bundleSize: 2.5, bundlePrice: 10 }],
  ])('rejects invalid bundle %j with 400', async (body) => {
    const res = await put(body);
    expect(res.status).toBe(400);
  });

  test('rejects clearing only one of size/price (would leave a half-set bundle) and keeps the bundle', async () => {
    const res = await put({ bundleSize: null });
    expect(res.status).toBe(400);
    const { rows } = await pool.query('SELECT bundle_size, bundle_price FROM products WHERE id = $1', [productId]);
    expect(rows[0].bundle_size).toBe(3);
  });

  test('a price-only partial update keeps the size', async () => {
    const res = await put({ bundlePrice: 1700 });
    expect(res.status).toBe(200);
    const { rows } = await pool.query('SELECT bundle_size, bundle_price FROM products WHERE id = $1', [productId]);
    expect(rows[0].bundle_size).toBe(3);
    expect(parseFloat(rows[0].bundle_price)).toBe(1700);
  });

  test('a buyer cannot set a bundle', async () => {
    const res = await put({ bundleSize: 4, bundlePrice: 2000 }, buyerToken);
    expect([401, 403]).toContain(res.status);
  });

  test('admin can clear the bundle with null size and price', async () => {
    const res = await put({ bundleSize: null, bundlePrice: null });
    expect(res.status).toBe(200);
    const view = await getProduct();
    const product = view.body.data.product || view.body.data;
    expect(product.bundle).toBeNull();
  });

  test('GET /pricing includes the bundle with cost-side fields for admins', async () => {
    await put({ bundleSize: 3, bundlePrice: 1768 });
    const res = await request(app)
      .get('/api/pricing?search=Bundle API product')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    const item = res.body.data.products.find((x) => x.id === productId);
    expect(item.bundle.marginPercent).toBeCloseTo(32.13, 2);
  });

  describe('product create/update endpoints', () => {
    const created = [];
    afterAll(async () => {
      for (const id of created) {
        await pool.query('DELETE FROM price_history WHERE product_id = $1', [id]);
        await pool.query('DELETE FROM products WHERE id = $1', [id]);
      }
    });

    const create = (body) =>
      request(app).post('/api/products').set('Authorization', `Bearer ${adminToken}`).send(body);

    test('creates a product with a bundle and returns it with margin for the admin', async () => {
      const res = await create({
        sku: `BPC-${stamp}-1`, name: 'With bundle', quantity: 20, unit: 'ltr',
        sellingPrice: 614, displayPrice: 938, costPrice: 400,
        bundleSize: 3, bundlePrice: 1768,
      });
      expect(res.status).toBe(201);
      created.push(res.body.data.id);
      expect(res.body.data.bundle.size).toBe(3);
      expect(res.body.data.bundle.marginPercent).toBeCloseTo(32.13, 2);
    });

    test('rejects a half-set bundle on create with 400 (not 500) and stores nothing', async () => {
      const res = await create({ sku: `BPC-${stamp}-2`, name: 'Half bundle', quantity: 1, sellingPrice: 10, bundleSize: 3 });
      expect(res.status).toBe(400);
      const { rows } = await pool.query('SELECT 1 FROM products WHERE sku = $1', [`BPC-${stamp}-2`]);
      expect(rows.length).toBe(0);
    });

    test('rejects a half-set bundle on update with 400 and keeps the existing bundle', async () => {
      const res = await request(app)
        .put(`/api/products/${created[0]}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ bundlePrice: '' });
      expect(res.status).toBe(400);
      const { rows } = await pool.query('SELECT bundle_size FROM products WHERE id = $1', [created[0]]);
      expect(rows[0].bundle_size).toBe(3);
    });

    test('update can clear the bundle with empty strings and records history', async () => {
      const res = await request(app)
        .put(`/api/products/${created[0]}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ bundleSize: '', bundlePrice: '' });
      expect(res.status).toBe(200);
      expect(res.body.data.bundle).toBeNull();
      const { rows } = await pool.query(
        'SELECT previous_bundle_size, new_bundle_size FROM price_history WHERE product_id = $1 AND previous_bundle_size IS NOT NULL',
        [created[0]]
      );
      expect(rows.length).toBe(1);
      expect(rows[0].new_bundle_size).toBeNull();
    });
  });
});
