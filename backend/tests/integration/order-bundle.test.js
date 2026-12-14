const pool = require('../../src/config/db');
const cartModel = require('../../src/models/cartModel');
const addressModel = require('../../src/models/addressModel');
const orderService = require('../../src/services/orderService');
const deliveryModel = require('../../src/models/deliveryModel');
const deliveryService = require('../../src/services/deliveryService');
const analyticsService = require('../../src/services/analyticsService');
const { createTestUser, cleanupTestUsers } = require('../helpers/testAuth');

describe('Orders: bundle purchases', () => {
  const stamp = Date.now();
  let buyer;
  let addressId;
  const products = [];

  // bundle of 3 @ 1768 (unit 614, cost 400); stock as given
  const mkProduct = async (tag, stock, { bundle = true, cost = 400 } = {}) => {
    const r = await pool.query(
      `INSERT INTO products (sku, name, quantity, unit, price, selling_price, display_price, cost_price, status, bundle_size, bundle_price)
       VALUES ($1, $1, $2, 'ltr', 614, 614, 938, $3, 'active', $4, $5) RETURNING id`,
      [`OB-${tag}-${stamp}`, stock, cost, bundle ? 3 : null, bundle ? 1768 : null]
    );
    products.push(r.rows[0].id);
    return r.rows[0].id;
  };
  const stockOf = async (id) => parseInt((await pool.query('SELECT quantity FROM products WHERE id = $1', [id])).rows[0].quantity, 10);
  const place = () => orderService.placeOrder(buyer.user.id, buyer.firebaseUid, { addressId, paymentMethod: 'COD' });

  beforeAll(async () => {
    buyer = await createTestUser({ email: `ob-${stamp}@test.com`, name: 'Order Buyer', role: 'buyer' });
    const a = await addressModel.createAddress(buyer.user.id, {
      name: 'Home', phone: '9999999999', addressLine1: '1 Test St', city: 'City', state: 'State', postalCode: '123456', isDefault: true,
    });
    addressId = a.id;
  });

  beforeEach(async () => {
    await pool.query('DELETE FROM cart_items WHERE user_id = $1', [buyer.user.id]);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM cart_items WHERE user_id = $1', [buyer.user.id]);
    await pool.query('DELETE FROM orders WHERE user_id = $1', [buyer.user.id]);
    await pool.query('DELETE FROM stock_transactions WHERE product_id = ANY($1)', [products]).catch(() => {});
    await pool.query('DELETE FROM products WHERE id = ANY($1)', [products]);
    await cleanupTestUsers([buyer.user.id]);
    await pool.end();
  });

  test('a bundle line is priced at the bundle price, snapshots its size and deducts units', async () => {
    const p = await mkProduct('A', 20);
    await cartModel.addToCart(buyer.user.id, p, 2, 'bundle');
    const order = await place();
    expect(order.totalAmount).toBe(3536);
    expect(order.items).toHaveLength(1);
    expect(order.items[0]).toMatchObject({ purchaseType: 'bundle', bundleSize: 3, quantity: 2, unitPrice: 1768, totalPrice: 3536 });
    expect(await stockOf(p)).toBe(14);
  });

  test('mixed unit and bundle lines for the same product: price each line, deduct the summed units once', async () => {
    const p = await mkProduct('B', 20);
    await cartModel.addToCart(buyer.user.id, p, 2, 'unit');
    await cartModel.addToCart(buyer.user.id, p, 1, 'bundle');
    const order = await place();
    expect(order.totalAmount).toBe(2 * 614 + 1768);
    expect(order.items.map((i) => i.purchaseType).sort()).toEqual(['bundle', 'unit']);
    expect(await stockOf(p)).toBe(20 - 2 - 3);
  });

  test('combined units beyond stock are rejected, nothing is deducted and the cart stays (6 units + bundle of 3... > 8)', async () => {
    const p = await mkProduct('C', 8);
    await cartModel.addToCart(buyer.user.id, p, 6, 'unit');
    await cartModel.addToCart(buyer.user.id, p, 1, 'bundle');
    await expect(place()).rejects.toThrow(/stock/i);
    expect(await stockOf(p)).toBe(8);
    expect(await cartModel.getUserCart(buyer.user.id)).toHaveLength(2);
  });

  test('a bundle the admin removed after adding blocks checkout and names the product', async () => {
    const p = await mkProduct('D', 20);
    await cartModel.addToCart(buyer.user.id, p, 1, 'bundle');
    await pool.query('UPDATE products SET bundle_size = NULL, bundle_price = NULL WHERE id = $1', [p]);
    await expect(place()).rejects.toThrow(/bundle.*OB-D-/i);
    expect(await stockOf(p)).toBe(20);
  });

  test('a bundle price changed before checkout is charged at the current price', async () => {
    const p = await mkProduct('E', 20);
    await cartModel.addToCart(buyer.user.id, p, 1, 'bundle');
    await pool.query('UPDATE products SET bundle_price = 1700 WHERE id = $1', [p]);
    const order = await place();
    expect(order.totalAmount).toBe(1700);
  });

  test('order history keeps the snapshot after the bundle is edited or removed', async () => {
    const p = await mkProduct('F', 20);
    await cartModel.addToCart(buyer.user.id, p, 2, 'bundle');
    const order = await place();
    await pool.query('UPDATE products SET bundle_size = 5, bundle_price = 999 WHERE id = $1', [p]);
    await pool.query('UPDATE products SET bundle_size = NULL, bundle_price = NULL WHERE id = $1', [p]);
    const details = await orderService.getOrderDetails(order.id, buyer.user.id, 'buyer');
    expect(details.items[0]).toMatchObject({ purchaseType: 'bundle', bundleSize: 3, unitPrice: 1768, quantity: 2 });
  });

  test('cancelling a bundle order restores quantity x bundle size units', async () => {
    const p = await mkProduct('G', 20);
    await cartModel.addToCart(buyer.user.id, p, 2, 'bundle');
    const order = await place();
    expect(await stockOf(p)).toBe(14);
    await orderService.cancelOrder(order.id, buyer.user.id, 'buyer', 'test');
    expect(await stockOf(p)).toBe(20);
  });

  test('unit-only orders are unchanged (purchaseType unit, bundleSize null)', async () => {
    const p = await mkProduct('H', 20, { bundle: false });
    await cartModel.addToCart(buyer.user.id, p, 3);
    const order = await place();
    expect(order.items[0]).toMatchObject({ purchaseType: 'unit', bundleSize: null, quantity: 3, unitPrice: 614 });
    expect(order.totalAmount).toBe(1842);
    expect(await stockOf(p)).toBe(17);
  });

  test('analytics count bundle sales in units and cost them per unit', async () => {
    const p = await mkProduct('I', 50, { cost: 40 });
    await cartModel.addToCart(buyer.user.id, p, 2, 'bundle'); // 2 bundles x 3 = 6 units
    await new Promise((r) => setTimeout(r, 100));
    const start = new Date(); // isolates this test's order from earlier ones
    await new Promise((r) => setTimeout(r, 100));
    await place();
    const end = new Date(Date.now() + 3600 * 1000);
    const sales = await analyticsService.calculateSalesAnalytics(start, end);
    const top = sales.topProducts.find((x) => x.sku === `OB-I-${stamp}`);
    expect(parseInt(top.units_sold, 10)).toBe(6);
    expect(parseFloat(top.revenue)).toBe(3536);
    const fin = await analyticsService.calculateFinancialSummaryAnalytics(start, end);
    expect(parseFloat(fin.costAnalysis.total_cogs)).toBe(6 * 40);
    expect(parseFloat(fin.costAnalysis.gross_profit)).toBe(3536 - 6 * 40);
  });

  test('delivery details (the picking list) expose the purchase type and bundle size', async () => {
    const p = await mkProduct('J', 20);
    await cartModel.addToCart(buyer.user.id, p, 2, 'bundle');
    const order = await place();
    const delivery = await deliveryModel.createDelivery({
      orderId: order.id, customerName: 'Order Buyer', customerPhone: '9999999999', deliveryAddress: {},
    });
    const details = await deliveryService.getDeliveryDetails(delivery.id, buyer.user.id, 'admin');
    expect(details.orderItems).toHaveLength(1);
    expect(details.orderItems[0]).toMatchObject({ purchaseType: 'bundle', bundleSize: 3, quantity: 2 });
  });
});
