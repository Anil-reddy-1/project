const pool = require('../../src/config/db');
const { initializeTables } = require('../../src/models/createTables');

const columnsOf = async (table) => {
  const r = await pool.query(
    'SELECT column_name FROM information_schema.columns WHERE table_name = $1',
    [table]
  );
  return r.rows.map((x) => x.column_name);
};

describe('bundle pricing schema', () => {
  let productId;
  let userId;

  beforeAll(async () => {
    await initializeTables();
    const u = await pool.query(
      `INSERT INTO users (firebase_uid, email, name, role)
       VALUES ($1, $2, 'Schema Test', 'buyer') RETURNING id`,
      [`schema-${Date.now()}`, `schema-${Date.now()}@test.com`]
    );
    userId = u.rows[0].id;
    const p = await pool.query(
      `INSERT INTO products (sku, name, quantity, unit, price)
       VALUES ($1, 'Schema product', 10, 'unit', 100) RETURNING id`,
      [`SCHEMA-${Date.now()}`]
    );
    productId = p.rows[0].id;
  });

  afterAll(async () => {
    await pool.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);
    await pool.query('DELETE FROM products WHERE id = $1', [productId]);
    await pool.query('DELETE FROM users WHERE id = $1', [userId]);
    await pool.end();
  });

  test('initializeTables is idempotent', async () => {
    await expect(initializeTables()).resolves.not.toThrow();
  });

  test('adds the bundle columns to products, price_history, cart_items, order_items', async () => {
    expect(await columnsOf('products')).toEqual(
      expect.arrayContaining(['bundle_size', 'bundle_price', 'bundle_display_price'])
    );
    expect(await columnsOf('price_history')).toEqual(
      expect.arrayContaining([
        'previous_bundle_price',
        'new_bundle_price',
        'previous_bundle_size',
        'new_bundle_size',
      ])
    );
    expect(await columnsOf('cart_items')).toContain('purchase_type');
    expect(await columnsOf('order_items')).toEqual(
      expect.arrayContaining(['purchase_type', 'bundle_size'])
    );
  });

  test('rejects bundle_size of 1', async () => {
    await expect(
      pool.query('UPDATE products SET bundle_size = 1, bundle_price = 10 WHERE id = $1', [productId])
    ).rejects.toThrow();
  });

  test('rejects a half-set bundle (size without price, price without size)', async () => {
    await expect(
      pool.query('UPDATE products SET bundle_size = 3 WHERE id = $1', [productId])
    ).rejects.toThrow();
    await expect(
      pool.query('UPDATE products SET bundle_price = 10 WHERE id = $1', [productId])
    ).rejects.toThrow();
  });

  test('accepts a valid bundle and a cleared bundle', async () => {
    await pool.query('UPDATE products SET bundle_size = 3, bundle_price = 250 WHERE id = $1', [productId]);
    await pool.query('UPDATE products SET bundle_size = NULL, bundle_price = NULL WHERE id = $1', [productId]);
  });

  test('cart_items allows the same product once per purchase_type, not twice', async () => {
    const ins = (type) =>
      pool.query(
        'INSERT INTO cart_items (user_id, product_id, quantity, purchase_type) VALUES ($1, $2, 1, $3)',
        [userId, productId, type]
      );
    await ins('unit');
    await ins('bundle');
    await expect(ins('unit')).rejects.toThrow(/unique|duplicate/i);
  });

  test('rejects an unknown purchase_type', async () => {
    await expect(
      pool.query(
        'INSERT INTO cart_items (user_id, product_id, quantity, purchase_type) VALUES ($1, $2, 1, $3)',
        [userId, productId, 'pallet']
      )
    ).rejects.toThrow();
  });
});
