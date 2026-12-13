const pool = require('../config/db');
const orderModel = require('../models/orderModel');
const cartModel = require('../models/cartModel');
const addressModel = require('../models/addressModel');
const stockModel = require('../models/stockModel');
const userModel = require('../models/userModel');
const deliveryModel = require('../models/deliveryModel');
const notificationService = require('./notificationService');
const { NotFoundError, BadRequestError, ForbiddenError, ConflictError } = require('../utils/error');
const {
  PICKUP_OTP_TTL_MS,
  DELIVERY_OTP_TTL_MS,
  BUYER_REGENERATE_COOLDOWN_MS,
  generateOtp,
  isExpired,
  needsNewOtp,
} = require('../utils/otp');

/**
 * Throws if any bundle line's bundle no longer exists (admin removed it after it was added).
 */
function assertBundlesAvailable(cartItems) {
  const gone = cartItems.filter((item) => item.bundleUnavailable);
  if (gone.length > 0) {
    const names = gone.map((item) => item.product.name).join(', ');
    throw new BadRequestError(
      `The wholesale bundle is no longer available for: ${names}. Remove it from your cart to continue.`
    );
  }
}

/**
 * Stock requirements in UNITS, summed per product across unit and bundle lines,
 * so a product held as singles and as a bundle is checked (and deducted) once.
 */
function unitsByProduct(cartItems) {
  const totals = new Map();
  for (const item of cartItems) {
    totals.set(item.product.id, (totals.get(item.product.id) || 0) + item.unitsRequired);
  }
  return [...totals.entries()].map(([productId, quantity]) => ({ productId, quantity }));
}

/**
 * Look up the delivery partner currently assigned to an order (null if none).
 */
async function findAssignedDelivery(orderId) {
  try {
    const delivery = await deliveryModel.findDeliveryByOrderId(orderId);
    return delivery && delivery.deliveryPartnerId ? delivery : null;
  } catch (err) {
    console.error('Failed to look up delivery for order:', err);
    return null;
  }
}

/**
 * Order Business Logic Service
 * Handles order creation, validation, stock deduction, and order management
 */

/**
 * Place a new order from user's cart
 * - Validates cart is not empty
 * - Validates address exists
 * - Validates stock availability
 * - Creates order with order items
 * - Deducts stock
 * - Clears cart
 * - Returns order details
 */
async function placeOrder(userId, firebaseUid, { addressId, paymentMethod = 'COD', notes }) {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // 1. Get user's cart
    const cartItems = await cartModel.getUserCart(userId);
    
    if (!cartItems || cartItems.length === 0) {
      throw new BadRequestError('Cart is empty. Please add items to cart before placing order.');
    }
    
    // 2. Validate address exists and belongs to user
    const address = await addressModel.getAddressById(addressId, userId);
    
    if (!address) {
      throw new NotFoundError('Delivery address not found or does not belong to user.', 'Address');
    }
    
    // 3. Prepare items for stock validation (units, summed per product)
    assertBundlesAvailable(cartItems);
    const itemsToValidate = unitsByProduct(cartItems);
    
    // 4. Validate stock availability
    const stockValidation = await stockModel.validateStockAvailability(itemsToValidate);
    
    const unavailableItems = stockValidation.filter(item => !item.available);
    
    if (unavailableItems.length > 0) {
      const errorDetails = unavailableItems.map(item => 
        `${item.productName}: ${item.reason} (Available: ${item.availableQuantity}, Requested: ${item.requestedQuantity})`
      ).join('; ');
      
      throw new BadRequestError(`Stock not available for some items: ${errorDetails}`);
    }
    
    // 5. Calculate total amount
    let totalAmount = 0;
    const orderItemsData = [];
    
    for (const cartItem of cartItems) {
      // linePrice is the price of one cart quantity: selling price (unit) or bundle price (bundle)
      const unitPrice = parseFloat(cartItem.linePrice);
      const itemTotal = unitPrice * cartItem.quantity;
      totalAmount += itemTotal;
      
      orderItemsData.push({
        productId: cartItem.product.id,
        productName: cartItem.product.name,
        productSku: cartItem.product.sku,
        quantity: cartItem.quantity,
        unitPrice,
        totalPrice: itemTotal,
        purchaseType: cartItem.purchaseType,
        bundleSize: cartItem.purchaseType === 'bundle' ? cartItem.product.bundle.size : null
      });
    }
    
    // 6. Create order
    const orderData = {
      userId,
      firebaseUid,
      totalAmount,
      paymentMethod: paymentMethod || 'COD',
      paymentStatus: 'pending',
      orderStatus: 'confirmed', // Set to confirmed immediately for COD
      deliveryAddress: {
        name: address.name,
        phone: address.phone,
        addressLine1: address.addressLine1,
        addressLine2: address.addressLine2,
        city: address.city,
        state: address.state,
        postalCode: address.postalCode
      },
      notes: notes || null
    };
    
    const order = await orderModel.createOrder(orderData, orderItemsData, client);
    
    // 7. Deduct stock once per product, in units
    for (const item of itemsToValidate) {
      await stockModel.deductStock(
        item.productId,
        item.quantity,
        `Order ${order.orderNumber}`,
        order.id,
        client
      );
    }
    
    // 8. Clear user's cart
    await client.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);
    
    await client.query('COMMIT');
    
    // 9. Send order confirmation notification (non-blocking)
    notificationService.sendOrderConfirmation(userId, order).catch(err => {
      console.error('Failed to send order confirmation notification:', err);
    });
    
    // 10. Notify all supervisors about new order (non-blocking)
    notificationService.notifySupervisorsNewOrder(order).catch(err => {
      console.error('Failed to notify supervisors:', err);
    });
    
    return order;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Get order details with permission check
 * - Admins can view any order
 * - Buyers can only view their own orders
 */
async function getOrderDetails(orderId, userId, userRole) {
  const order = await orderModel.findOrderById(orderId);
  
  if (!order) {
    throw new NotFoundError(`Order with ID '${orderId}' not found.`, 'Order');
  }
  
  // Permission check: admin/supervisor view all, buyer views own, assigned delivery partner views assigned order
  let isAssignedDeliveryPartner = false;
  if (userRole === 'delivery') {
    try {
      const delivery = await deliveryModel.findDeliveryByOrderId(order.id);
      if (delivery && delivery.deliveryPartnerId === userId) {
        isAssignedDeliveryPartner = true;
      }
    } catch (err) {
      // Ignore
    }
  }

  if (userRole !== 'admin' && userRole !== 'supervisor' && order.userId !== userId && !isAssignedDeliveryPartner) {
    throw new ForbiddenError('You do not have permission to view this order.');
  }
  
  // Hide OTP from non-supervisor roles (only supervisor sees OTP to tell delivery partner)
  if (userRole !== 'supervisor' && userRole !== 'admin') {
    order.pickupOtp = null;
    order.pickupOtpExpiresAt = null;
  }

  // Hide delivery OTP from delivery partner (buyer, admin, and supervisor see it)
  if (userRole === 'delivery') {
    order.deliveryOtp = null;
    order.deliveryOtpExpiresAt = null;
  }
  
  // Attach delivery partner details if assigned
  if (['assigned', 'in_transit', 'delivered', 'completed'].includes(order.orderStatus)) {
    try {
      const delivery = await deliveryModel.findDeliveryByOrderId(order.id);
      if (delivery && delivery.deliveryPartnerId) {
        order.deliveryPartnerId = delivery.deliveryPartnerId;
        const partner = await userModel.findUserById(delivery.deliveryPartnerId);
        if (partner) {
          order.deliveryPartnerName = partner.name;
          order.deliveryPartner = partner;
        }
      }
    } catch (err) {
      // Ignore error if delivery mapping fails
      console.error("Failed to fetch delivery details:", err);
    }
  }

  return order;
}

/**
 * Get order by order number with permission check
 */
async function getOrderByNumber(orderNumber, userId, userRole) {
  const order = await orderModel.findOrderByOrderNumber(orderNumber);
  
  if (!order) {
    throw new NotFoundError(`Order with number '${orderNumber}' not found.`, 'Order');
  }
  
  // Permission check: admin/supervisor view all, buyer views own, assigned delivery partner views assigned order
  let isAssignedDeliveryPartner = false;
  if (userRole === 'delivery') {
    try {
      const delivery = await deliveryModel.findDeliveryByOrderId(order.id);
      if (delivery && delivery.deliveryPartnerId === userId) {
        isAssignedDeliveryPartner = true;
      }
    } catch (err) {
      // Ignore
    }
  }

  if (userRole !== 'admin' && userRole !== 'supervisor' && order.userId !== userId && !isAssignedDeliveryPartner) {
    throw new ForbiddenError('You do not have permission to view this order.');
  }
  
  // Attach delivery partner details if assigned
  if (['assigned', 'in_transit', 'delivered', 'completed'].includes(order.orderStatus)) {
    try {
      const delivery = await deliveryModel.findDeliveryByOrderId(order.id);
      if (delivery && delivery.deliveryPartnerId) {
        order.deliveryPartnerId = delivery.deliveryPartnerId;
        const partner = await userModel.findUserById(delivery.deliveryPartnerId);
        if (partner) {
          order.deliveryPartnerName = partner.name;
          order.deliveryPartner = partner;
        }
      }
    } catch (err) {
      console.error("Failed to fetch delivery details:", err);
    }
  }

  // Hide pickup OTP from non-supervisor roles
  if (userRole !== 'supervisor' && userRole !== 'admin') {
    order.pickupOtp = null;
    order.pickupOtpExpiresAt = null;
  }

  // Hide delivery OTP from delivery partner
  if (userRole === 'delivery') {
    order.deliveryOtp = null;
    order.deliveryOtpExpiresAt = null;
  }
  
  return order;
}

/**
 * Get user's orders with pagination and filters
 */
async function getUserOrders(userId, { page = 1, limit = 20, status, dateFrom, dateTo } = {}) {
  return await orderModel.findOrdersByUserId(userId, {
    page: parseInt(page, 10) || 1,
    limit: Math.min(100, parseInt(limit, 10) || 20),
    status,
    dateFrom,
    dateTo
  });
}

/**
 * Get all orders (admin only) with pagination and filters
 */
async function getAllOrders({ page = 1, limit = 20, status, paymentStatus, dateFrom, dateTo, search } = {}) {
  return await orderModel.findAllOrders({
    page: parseInt(page, 10) || 1,
    limit: Math.min(100, parseInt(limit, 10) || 20),
    status,
    paymentStatus,
    dateFrom,
    dateTo,
    search
  });
}

/**
 * Update order status (admin or supervisor)
 * Validates status transitions
 */
async function updateOrderStatus(orderId, newStatus, userId, userRole, notes = null) {
  // Only admins and supervisors can update order status
  if (userRole !== 'admin' && userRole !== 'supervisor') {
    throw new ForbiddenError('Only administrators and supervisors can update order status.');
  }
  
  const order = await orderModel.findOrderById(orderId);
  
  if (!order) {
    throw new NotFoundError(`Order with ID '${orderId}' not found.`, 'Order');
  }
  
  // Validate status transition
  const validStatuses = ['pending', 'confirmed', 'preparing', 'packed', 'assigned', 'delivered', 'completed', 'cancelled'];
  
  if (!validStatuses.includes(newStatus)) {
    throw new BadRequestError(`Invalid order status. Valid statuses: ${validStatuses.join(', ')}`);
  }
  
  // Supervisor can only set: preparing, packed, assigned
  if (userRole === 'supervisor' && !['preparing', 'packed', 'assigned'].includes(newStatus)) {
    throw new ForbiddenError('Supervisors can only mark orders as preparing, packed, or assigned.');
  }
  
  // Business rules for status transitions
  const currentStatus = order.orderStatus;
  
  // Can't change completed or cancelled orders
  if (currentStatus === 'completed' || currentStatus === 'cancelled') {
    throw new BadRequestError(`Cannot change status of ${currentStatus} orders.`);
  }
  
  // Can't go backwards in status (except cancellation)
  const statusOrder = {
    'pending': 0,
    'confirmed': 1,
    'preparing': 2,
    'packed': 3,
    'assigned': 4,
    'delivered': 5,
    'completed': 6,
    'cancelled': -1
  };
  
  if (newStatus !== 'cancelled' && (statusOrder[newStatus] || 0) < (statusOrder[currentStatus] || 0)) {
    throw new BadRequestError(`Cannot change order status from ${currentStatus} to ${newStatus}.`);
  }
  
  // Update order status
  const updatedOrder = await orderModel.updateOrderStatus(orderId, newStatus, notes);
  
  return updatedOrder;
}

/**
 * Mark order as preparing (supervisor)
 */
async function markAsPreparing(orderId, supervisorId) {
  const order = await orderModel.findOrderById(orderId);
  
  if (!order) {
    throw new NotFoundError(`Order with ID '${orderId}' not found.`, 'Order');
  }
  
  if (order.orderStatus !== 'confirmed') {
    throw new BadRequestError(`Order must be in 'confirmed' status to start preparing. Current: '${order.orderStatus}'.`);
  }
  
  const updatedOrder = await orderModel.updateOrderStatus(orderId, 'preparing', `Preparation started by supervisor`);
  return updatedOrder;
}

/**
 * Mark order as packed (supervisor)
 * Generates a 6-digit OTP for delivery partner verification
 * Notifies all active delivery partners
 */
async function markAsPacked(orderId, supervisorId) {
  const order = await orderModel.findOrderById(orderId);
  
  if (!order) {
    throw new NotFoundError(`Order with ID '${orderId}' not found.`, 'Order');
  }
  
  if (order.orderStatus !== 'preparing') {
    throw new BadRequestError(`Order must be in 'preparing' status to mark as packed. Current: '${order.orderStatus}'.`);
  }
  
  // Generate 6-digit OTP
  const otp = generateOtp();
  const otpExpiresAt = new Date(Date.now() + PICKUP_OTP_TTL_MS);
  
  // Update order with OTP and status
  const query = `
    UPDATE orders
    SET order_status = 'packed', pickup_otp = $1, pickup_otp_expires_at = $2,
        notes = COALESCE(notes || E'\n', '') || $3, updated_at = CURRENT_TIMESTAMP
    WHERE id = $4
    RETURNING *;
  `;
  const result = await pool.query(query, [otp, otpExpiresAt, `Packed by supervisor. OTP generated.`, orderId]);
  const updatedOrder = orderModel.mapOrderRow(result.rows[0]);
  
  // Notify all active delivery partners (non-blocking)
  notificationService.notifyDeliveryPartnersOrderPacked(updatedOrder).catch(err => {
    console.error('Failed to notify delivery partners:', err);
  });
  
  return updatedOrder;
}

/**
 * Regenerate the pickup OTP for a packed/assigned order — used when the original
 * OTP has expired (or was lost) before the delivery partner could pick up the order.
 */
async function regeneratePickupOtp(orderId, supervisorId) {
  const order = await orderModel.findOrderById(orderId);

  if (!order) {
    throw new NotFoundError(`Order with ID '${orderId}' not found.`, 'Order');
  }

  if (!['packed', 'assigned'].includes(order.orderStatus)) {
    throw new BadRequestError(
      `Pickup OTP can only be regenerated for packed or assigned orders. Current: '${order.orderStatus}'.`
    );
  }

  const otp = generateOtp();
  const otpExpiresAt = new Date(Date.now() + PICKUP_OTP_TTL_MS);

  const query = `
    UPDATE orders
    SET pickup_otp = $1, pickup_otp_expires_at = $2,
        notes = COALESCE(notes || E'\n', '') || $3, updated_at = CURRENT_TIMESTAMP
    WHERE id = $4
    RETURNING *;
  `;
  const result = await pool.query(query, [otp, otpExpiresAt, 'Pickup OTP regenerated by supervisor.', orderId]);
  const updatedOrder = orderModel.mapOrderRow(result.rows[0]);

  // Let the assigned partner know the code they may have been given no longer works
  const delivery = await findAssignedDelivery(orderId);
  if (delivery) {
    notificationService.sendPartnerOtpChanged(delivery.deliveryPartnerId, 'pickup', {
      id: updatedOrder.id,
      deliveryId: delivery.id,
      orderNumber: updatedOrder.orderNumber
    }).catch(err => console.error('Failed to notify partner about regenerated pickup OTP:', err));
  }

  return updatedOrder;
}

/**
 * Regenerate the buyer-facing delivery OTP — used when it expired or was lost before the
 * delivery partner could verify it at the door.
 * - Buyers can regenerate OTPs for their own orders (rate-limited)
 * - Supervisors/admins can regenerate for any order; the buyer is sent the new OTP
 */
async function regenerateDeliveryOtp(orderId, userId, userRole) {
  const order = await orderModel.findOrderById(orderId);

  if (!order) {
    throw new NotFoundError(`Order with ID '${orderId}' not found.`, 'Order');
  }

  const isStaff = userRole === 'admin' || userRole === 'supervisor';
  if (!isStaff && order.userId !== userId) {
    throw new ForbiddenError('You do not have permission to regenerate the OTP for this order.');
  }

  if (!['assigned', 'in_transit'].includes(order.orderStatus)) {
    throw new BadRequestError(
      `Delivery OTP can only be regenerated once the order is assigned and before it is delivered. Current: '${order.orderStatus}'.`
    );
  }

  if (order.deliveryOtpVerifiedAt) {
    throw new BadRequestError('The delivery OTP for this order has already been verified.');
  }

  // Throttle buyer-initiated regeneration. The OTP's issue time is derived from its expiry.
  if (!isStaff && order.deliveryOtp && order.deliveryOtpExpiresAt && !isExpired(order.deliveryOtpExpiresAt)) {
    const issuedAt = new Date(order.deliveryOtpExpiresAt).getTime() - DELIVERY_OTP_TTL_MS;
    const waitMs = issuedAt + BUYER_REGENERATE_COOLDOWN_MS - Date.now();
    if (waitMs > 0) {
      throw new BadRequestError(`Please wait ${Math.ceil(waitMs / 1000)} seconds before requesting a new OTP.`);
    }
  }

  const otp = generateOtp();
  const otpExpiresAt = new Date(Date.now() + DELIVERY_OTP_TTL_MS);
  const actor = isStaff ? 'supervisor' : 'buyer';

  const query = `
    UPDATE orders
    SET delivery_otp = $1, delivery_otp_expires_at = $2,
        notes = COALESCE(notes || E'\n', '') || $3, updated_at = CURRENT_TIMESTAMP
    WHERE id = $4 AND delivery_otp_verified_at IS NULL
    RETURNING *;
  `;
  const result = await pool.query(query, [otp, otpExpiresAt, `Delivery OTP regenerated by ${actor}.`, orderId]);
  if (result.rows.length === 0) {
    throw new BadRequestError('The delivery OTP for this order has already been verified.');
  }
  const updatedOrder = orderModel.mapOrderRow(result.rows[0]);

  // The buyer sees the new OTP on screen when they regenerate it themselves; when a
  // supervisor does it, send it to the buyer.
  if (isStaff) {
    notificationService.sendDeliveryOtpRegenerated(updatedOrder.userId, updatedOrder)
      .catch(err => console.error('Failed to notify buyer about regenerated delivery OTP:', err));
  }

  const delivery = await findAssignedDelivery(orderId);
  if (delivery) {
    notificationService.sendPartnerOtpChanged(delivery.deliveryPartnerId, 'delivery', {
      id: updatedOrder.id,
      deliveryId: delivery.id,
      orderNumber: updatedOrder.orderNumber
    }).catch(err => console.error('Failed to notify partner about regenerated delivery OTP:', err));
  }

  return updatedOrder;
}

/**
 * Supervisor marks a delivered order as complete.
 * For COD orders the delivery partner must first hand over the collected cash; the
 * supervisor confirms receipt (`cashReceived`) in the same step, which also marks the
 * order as paid.
 */
async function completeOrder(orderId, supervisorId, { cashReceived = false } = {}) {
  const order = await orderModel.findOrderById(orderId);

  if (!order) {
    throw new NotFoundError(`Order with ID '${orderId}' not found.`, 'Order');
  }

  if (order.orderStatus !== 'delivered') {
    throw new BadRequestError(
      `Only delivered orders can be marked complete. Current: '${order.orderStatus}'.`
    );
  }

  const cashPending = order.cashHandoverStatus === 'pending';
  if (cashPending && !cashReceived) {
    throw new BadRequestError(
      `Confirm you have received ₹${order.totalAmount.toFixed(2)} cash from the delivery partner before completing this order.`
    );
  }

  const updatedOrder = await orderModel.markOrderCompleted(orderId, {
    settleCash: cashPending,
    note: cashPending
      ? 'Cash received from delivery partner. Order marked complete by supervisor.'
      : 'Order marked complete by supervisor.'
  });

  if (!updatedOrder) {
    throw new ConflictError('This order was updated by someone else. Refresh and try again.');
  }

  notificationService.sendOrderCompleted(updatedOrder.userId, updatedOrder)
    .catch(err => console.error('Failed to send order completed notification:', err));

  if (cashPending) {
    const delivery = await findAssignedDelivery(orderId);
    if (delivery) {
      notificationService.sendCashHandoverConfirmed(delivery.deliveryPartnerId, updatedOrder)
        .catch(err => console.error('Failed to notify partner about cash handover:', err));
    }
  }

  return updatedOrder;
}

/**
 * Supervisor confirms they've physically received COD cash from the delivery partner.
 * Receiving the cash is the last step of a COD order, so this completes the order.
 */
async function confirmCashHandover(orderId, supervisorId) {
  const order = await orderModel.findOrderById(orderId);

  if (!order) {
    throw new NotFoundError(`Order with ID '${orderId}' not found.`, 'Order');
  }

  if (order.cashHandoverStatus !== 'pending') {
    throw new BadRequestError('This order has no cash handover pending collection.');
  }

  return completeOrder(orderId, supervisorId, { cashReceived: true });
}

/**
 * List COD orders whose cash is still with the delivery partner, awaiting supervisor collection.
 */
async function getCashPendingOrders() {
  return orderModel.findOrdersPendingCashHandover();
}

/**
 * Verify pickup OTP (delivery partner picks up order)
 */
async function verifyPickupOtp(orderId, otp, deliveryPartnerId) {
  const order = await orderModel.findOrderById(orderId);
  
  if (!order) {
    throw new NotFoundError(`Order with ID '${orderId}' not found.`, 'Order');
  }
  
  if (order.orderStatus !== 'packed' && order.orderStatus !== 'assigned') {
    throw new BadRequestError(`Order must be packed or assigned to verify OTP. Current: '${order.orderStatus}'.`);
  }
  
  if (!order.pickupOtp) {
    throw new BadRequestError('No OTP generated for this order.');
  }
  
  // Check OTP expiration
  if (isExpired(order.pickupOtpExpiresAt)) {
    throw new BadRequestError('OTP has expired. Please ask the supervisor to regenerate it.');
  }

  // Verify OTP
  if (order.pickupOtp !== otp) {
    throw new BadRequestError('Invalid OTP. Please check and try again.');
  }

  // Keep the buyer's delivery OTP issued at assignment; only issue one if missing/expired
  const reuseDeliveryOtp = !needsNewOtp(order.deliveryOtp, order.deliveryOtpExpiresAt);
  const deliveryOtp = reuseDeliveryOtp ? order.deliveryOtp : generateOtp();
  const deliveryOtpExpiresAt = reuseDeliveryOtp
    ? order.deliveryOtpExpiresAt
    : new Date(Date.now() + DELIVERY_OTP_TTL_MS);

  // Clear pickup OTP, set buyer delivery OTP, and update order status to in_transit
  const query = `
    UPDATE orders
    SET pickup_otp = NULL, 
        pickup_otp_expires_at = NULL,
        delivery_otp = $1,
        delivery_otp_expires_at = $2,
        order_status = 'in_transit',
        notes = COALESCE(notes || E'\n', '') || $3, 
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $4
    RETURNING *;
  `;
  const result = await pool.query(query, [
    deliveryOtp,
    deliveryOtpExpiresAt,
    'Order picked up by delivery partner. Buyer delivery OTP generated.',
    orderId
  ]);
  const updatedOrder = orderModel.mapOrderRow(result.rows[0]);

  // Sync delivery record if exists
  try {
    const delivery = await deliveryModel.findDeliveryByOrderId(orderId);
    if (delivery && delivery.status !== 'in_transit') {
      await deliveryModel.updateDeliveryStatus(delivery.id, 'in_transit', deliveryPartnerId, 'Order picked up by partner', pool);
      await deliveryModel.createStatusHistory(delivery.id, 'in_transit', deliveryPartnerId, 'Out for delivery', pool);
    }
  } catch (deliveryErr) {
    console.error('Failed to sync delivery status during pickup:', deliveryErr);
  }

  // Notify buyer with the delivery verification OTP
  notificationService.sendDeliveryStatusUpdate(order.userId, 'in_transit', {
    orderId: order.id,
    orderNumber: order.orderNumber,
    deliveryOtp
  }).catch(err => console.error('Failed to send pickup notification:', err));

  return updatedOrder;
}

/**
 * Cancel order
 * - Can only cancel if order is pending or confirmed
 * - Restores stock
 */
async function cancelOrder(orderId, userId, userRole, reason) {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const order = await orderModel.findOrderById(orderId);
    
    if (!order) {
      throw new NotFoundError(`Order with ID '${orderId}' not found.`, 'Order');
    }
    
    // Permission check: user can cancel own orders, admin can cancel any
    if (userRole !== 'admin' && order.userId !== userId) {
      throw new ForbiddenError('You do not have permission to cancel this order.');
    }
    
    // Can only cancel pending or confirmed orders
    if (!['pending', 'confirmed'].includes(order.orderStatus)) {
      throw new BadRequestError(`Cannot cancel order with status '${order.orderStatus}'. Only pending or confirmed orders can be cancelled.`);
    }
    
    // Restore stock for each item, in units (bundle lines: bundles x bundle size)
    for (const item of order.items) {
      await stockModel.restoreStock(
        item.productId,
        item.quantity * (item.purchaseType === 'bundle' && item.bundleSize ? item.bundleSize : 1),
        `Order ${order.orderNumber} cancelled: ${reason}`,
        order.id,
        client
      );
    }
    
    // Update order status to cancelled
    await client.query(
      `UPDATE orders SET order_status = 'cancelled', notes = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [`Cancelled: ${reason}`, orderId]
    );
    
    await client.query('COMMIT');
    
    return await orderModel.findOrderById(orderId);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Get user order statistics
 */
async function getUserOrderStatistics(userId) {
  return await orderModel.getUserOrderStats(userId);
}

/**
 * Validate order before placement
 * Returns validation errors if any
 */
async function validateOrderPlacement(userId, addressId) {
  const errors = [];
  
  // Check cart
  const cartItems = await cartModel.getUserCart(userId);
  if (!cartItems || cartItems.length === 0) {
    errors.push('Cart is empty');
  }
  
  // Check address
  const address = await addressModel.getAddressById(addressId, userId);
  if (!address) {
    errors.push('Invalid delivery address');
  }
  
  // Check stock
  if (cartItems && cartItems.length > 0) {
    cartItems.filter((item) => item.bundleUnavailable).forEach((item) => {
      errors.push(`${item.product.name}: wholesale bundle is no longer available`);
    });
    const itemsToValidate = unitsByProduct(cartItems);
    
    const stockValidation = await stockModel.validateStockAvailability(itemsToValidate);
    const unavailableItems = stockValidation.filter(item => !item.available);
    
    if (unavailableItems.length > 0) {
      unavailableItems.forEach(item => {
        errors.push(`${item.productName}: ${item.reason}`);
      });
    }
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

module.exports = {
  placeOrder,
  getOrderDetails,
  getOrderByNumber,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
  markAsPreparing,
  markAsPacked,
  regeneratePickupOtp,
  regenerateDeliveryOtp,
  completeOrder,
  confirmCashHandover,
  getCashPendingOrders,
  verifyPickupOtp,
  cancelOrder,
  getUserOrderStatistics,
  validateOrderPlacement
};
