const express = require('express');
const { getDb } = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { createNotification } = require('../utils/notifications');

const router = express.Router();

function attachOrderDetails(db, orders) {
  const itemsStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const reviewStmt = db.prepare('SELECT id, rating, comment, created_at FROM reviews WHERE order_id = ?');

  return orders.map((order) => ({
    ...order,
    items: itemsStmt.all(order.id),
    review: reviewStmt.get(order.id) || null
  }));
}

// Place a new Cash on Delivery (COD) order
router.post('/', authenticate, authorize('customer'), (req, res) => {
  const { restaurant_id, items, delivery_address, contact_phone = '', notes = '' } = req.body || {};

  if (!restaurant_id || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Restaurant and at least one cart item are required' });
  }
  if (!delivery_address || !String(delivery_address).trim()) {
    return res.status(400).json({ error: 'Delivery address is required' });
  }

  const db = getDb();
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ? AND is_approved = 1').get(restaurant_id);
  if (!restaurant) {
    return res.status(404).json({ error: 'Restaurant not found or unavailable' });
  }
  if (!restaurant.is_open) {
    return res.status(400).json({ error: 'This restaurant is currently closed for orders' });
  }

  let subtotal = 0;
  const resolvedItems = [];
  const menuStmt = db.prepare('SELECT * FROM menu_items WHERE id = ? AND restaurant_id = ?');

  for (const entry of items) {
    const qty = Number(entry.quantity);
    if (!entry.menu_item_id || !Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ error: 'Each cart item must have a valid menu_item_id and positive integer quantity' });
    }
    const menuItem = menuStmt.get(entry.menu_item_id, restaurant.id);
    if (!menuItem || !menuItem.is_available) {
      return res.status(400).json({ error: `Item "${menuItem ? menuItem.name : entry.menu_item_id}" is currently unavailable` });
    }
    subtotal += menuItem.price * qty;
    resolvedItems.push({
      menu_item_id: menuItem.id,
      item_name: menuItem.name,
      unit_price: menuItem.price,
      quantity: qty
    });
  }

  const deliveryFee = Number(restaurant.delivery_fee) || 0;
  const totalAmount = subtotal + deliveryFee;

  let orderId;
  db.exec('BEGIN');
  try {
    const orderInfo = db.prepare(`
      INSERT INTO orders (customer_id, restaurant_id, status, payment_method, subtotal, delivery_fee, total_amount, delivery_address, contact_phone, notes)
      VALUES (?, ?, 'placed', 'COD', ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      restaurant.id,
      subtotal,
      deliveryFee,
      totalAmount,
      String(delivery_address).trim(),
      String(contact_phone || req.user.phone || '').trim(),
      String(notes).trim()
    );
    orderId = Number(orderInfo.lastInsertRowid);

    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, menu_item_id, item_name, unit_price, quantity)
      VALUES (?, ?, ?, ?, ?)
    `);
    for (const item of resolvedItems) {
      insertItem.run(orderId, item.menu_item_id, item.item_name, item.unit_price, item.quantity);
    }

    createNotification(
      db,
      restaurant.owner_id,
      'New COD Order Received',
      `Order #${orderId} worth ₹${totalAmount.toFixed(0)} placed by ${req.user.name}.`,
      orderId
    );
    createNotification(
      db,
      req.user.id,
      'Order Placed',
      `Your COD order #${orderId} at ${restaurant.name} has been placed successfully.`,
      orderId
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const created = db.prepare(`
    SELECT o.*, r.name AS restaurant_name, r.cuisine AS restaurant_cuisine
    FROM orders o
    JOIN restaurants r ON r.id = o.restaurant_id
    WHERE o.id = ?
  `).get(orderId);

  res.status(201).json({ order: attachOrderDetails(db, [created])[0] });
});

// Customer: Order history
router.get('/my', authenticate, authorize('customer'), (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT o.*, r.name AS restaurant_name, r.cuisine AS restaurant_cuisine, r.image_url AS restaurant_image,
           dp.name AS delivery_partner_name, dp.phone AS delivery_partner_phone
    FROM orders o
    JOIN restaurants r ON r.id = o.restaurant_id
    LEFT JOIN users dp ON dp.id = o.delivery_partner_id
    WHERE o.customer_id = ?
    ORDER BY o.created_at DESC, o.id DESC
  `).all(req.user.id);

  res.json({ orders: attachOrderDetails(db, rows) });
});

// Restaurant Owner: Orders for their restaurants
router.get('/restaurant', authenticate, authorize('restaurant'), (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT o.*, r.name AS restaurant_name, c.name AS customer_name, c.phone AS customer_phone,
           dp.name AS delivery_partner_name
    FROM orders o
    JOIN restaurants r ON r.id = o.restaurant_id
    JOIN users c ON c.id = o.customer_id
    LEFT JOIN users dp ON dp.id = o.delivery_partner_id
    WHERE r.owner_id = ?
    ORDER BY o.created_at DESC, o.id DESC
  `).all(req.user.id);

  res.json({ orders: attachOrderDetails(db, rows) });
});

// Update order status (customer can cancel 'placed'; restaurant manages preparation flow)
router.patch('/:id/status', authenticate, (req, res) => {
  const { status } = req.body || {};
  const db = getDb();

  const order = db.prepare(`
    SELECT o.*, r.owner_id, r.name AS restaurant_name
    FROM orders o
    JOIN restaurants r ON r.id = o.restaurant_id
    WHERE o.id = ?
  `).get(req.params.id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  if (req.user.role === 'customer') {
    if (order.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    if (status !== 'cancelled' || order.status !== 'placed') {
      return res.status(400).json({ error: 'Customers can only cancel orders that are still in placed status' });
    }
  } else if (req.user.role === 'restaurant') {
    if (order.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized for this restaurant order' });
    }
    const allowedTransitions = {
      placed: ['confirmed', 'cancelled'],
      confirmed: ['preparing', 'cancelled'],
      preparing: ['ready_for_pickup'],
      ready_for_pickup: ['out_for_delivery']
    };
    const nextAllowed = allowedTransitions[order.status] || [];
    if (!nextAllowed.includes(status)) {
      return res.status(400).json({ error: `Cannot change status from ${order.status} to ${status}` });
    }
  } else if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized to change order status here' });
  }

  db.prepare(`
    UPDATE orders
    SET status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(status, order.id);

  const labelMap = {
    confirmed: 'Order Confirmed',
    preparing: 'Preparing Your Food',
    ready_for_pickup: 'Ready for Pickup',
    out_for_delivery: 'Out for Delivery',
    delivered: 'Order Delivered',
    cancelled: 'Order Cancelled'
  };

  createNotification(
    db,
    order.customer_id,
    labelMap[status] || 'Order Update',
    `Order #${order.id} from ${order.restaurant_name} is now "${status.replaceAll('_', ' ')}".`,
    order.id
  );

  if (req.user.role === 'customer' && status === 'cancelled') {
    createNotification(
      db,
      order.owner_id,
      'Order Cancelled by Customer',
      `Order #${order.id} was cancelled by the customer.`,
      order.id
    );
  }

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
  res.json({ order: updated });
});

module.exports = router;
