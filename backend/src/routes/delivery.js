const express = require('express');
const { getDb } = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { createNotification } = require('../utils/notifications');

const router = express.Router();

// Delivery Partner: View orders ready for pickup (unassigned)
router.get('/available', authenticate, authorize('delivery', 'admin'), (req, res) => {
  const db = getDb();
  const orders = db.prepare(`
    SELECT o.*, r.name AS restaurant_name, r.address AS restaurant_address, r.phone AS restaurant_phone,
           c.name AS customer_name, c.phone AS customer_phone
    FROM orders o
    JOIN restaurants r ON r.id = o.restaurant_id
    JOIN users c ON c.id = o.customer_id
    WHERE o.status = 'ready_for_pickup' AND o.delivery_partner_id IS NULL
    ORDER BY o.updated_at ASC
  `).all();

  const itemsStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  res.json({ orders: orders.map((o) => ({ ...o, items: itemsStmt.all(o.id) })) });
});

// Delivery Partner: View my assigned deliveries (active + completed)
router.get('/my', authenticate, authorize('delivery'), (req, res) => {
  const db = getDb();
  const orders = db.prepare(`
    SELECT o.*, r.name AS restaurant_name, r.address AS restaurant_address, r.phone AS restaurant_phone,
           c.name AS customer_name, c.phone AS customer_phone
    FROM orders o
    JOIN restaurants r ON r.id = o.restaurant_id
    JOIN users c ON c.id = o.customer_id
    WHERE o.delivery_partner_id = ?
    ORDER BY CASE WHEN o.status = 'out_for_delivery' THEN 0 ELSE 1 END, o.updated_at DESC
  `).all(req.user.id);

  const itemsStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  res.json({ orders: orders.map((o) => ({ ...o, items: itemsStmt.all(o.id) })) });
});

// Claim a ready_for_pickup order and mark it out_for_delivery
router.post('/:id/claim', authenticate, authorize('delivery'), (req, res) => {
  const db = getDb();
  const order = db.prepare(`
    SELECT o.*, r.name AS restaurant_name
    FROM orders o
    JOIN restaurants r ON r.id = o.restaurant_id
    WHERE o.id = ?
  `).get(req.params.id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  if (order.status !== 'ready_for_pickup' || order.delivery_partner_id !== null) {
    return res.status(400).json({ error: 'Order is no longer available for pickup' });
  }

  const result = db.prepare(`
    UPDATE orders
    SET delivery_partner_id = ?, status = 'out_for_delivery', updated_at = datetime('now')
    WHERE id = ? AND status = 'ready_for_pickup' AND delivery_partner_id IS NULL
  `).run(req.user.id, order.id);

  if (result.changes === 0) {
    return res.status(409).json({ error: 'Order was already claimed by another delivery partner' });
  }

  createNotification(
    db,
    order.customer_id,
    'Out for Delivery',
    `${req.user.name} has picked up Order #${order.id} from ${order.restaurant_name}. Keep ₹${order.total_amount.toFixed(0)} cash ready.`,
    order.id
  );

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
  res.json({ order: updated });
});

// Mark assigned order as delivered
router.patch('/:id/deliver', authenticate, authorize('delivery'), (req, res) => {
  const db = getDb();
  const order = db.prepare(`
    SELECT o.*, r.name AS restaurant_name, r.owner_id
    FROM orders o
    JOIN restaurants r ON r.id = o.restaurant_id
    WHERE o.id = ?
  `).get(req.params.id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  if (order.delivery_partner_id !== req.user.id) {
    return res.status(403).json({ error: 'This order is not assigned to you' });
  }
  if (order.status !== 'out_for_delivery') {
    return res.status(400).json({ error: 'Only orders currently out for delivery can be marked delivered' });
  }

  db.prepare(`
    UPDATE orders
    SET status = 'delivered', updated_at = datetime('now')
    WHERE id = ?
  `).run(order.id);

  createNotification(
    db,
    order.customer_id,
    'Order Delivered',
    `Order #${order.id} from ${order.restaurant_name} has been delivered. Enjoy your meal and leave a review!`,
    order.id
  );
  createNotification(
    db,
    order.owner_id,
    'Order Delivered',
    `Order #${order.id} was delivered by ${req.user.name} (COD ₹${order.total_amount.toFixed(0)}).`,
    order.id
  );

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
  res.json({ order: updated });
});

module.exports = router;
