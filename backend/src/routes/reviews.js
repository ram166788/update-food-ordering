const express = require('express');
const { getDb } = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { createNotification } = require('../utils/notifications');

const router = express.Router();

// Submit a rating and review for a delivered order
router.post('/', authenticate, authorize('customer'), (req, res) => {
  const { order_id, rating, comment = '' } = req.body || {};
  const numericRating = Number(rating);

  if (!order_id || !Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ error: 'Order ID and an integer rating between 1 and 5 are required' });
  }

  const db = getDb();
  const order = db.prepare(`
    SELECT o.*, r.owner_id, r.name AS restaurant_name
    FROM orders o
    JOIN restaurants r ON r.id = o.restaurant_id
    WHERE o.id = ? AND o.customer_id = ?
  `).get(order_id, req.user.id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  if (order.status !== 'delivered') {
    return res.status(400).json({ error: 'You can only review an order after it has been delivered' });
  }

  const existing = db.prepare('SELECT id FROM reviews WHERE order_id = ?').get(order.id);
  if (existing) {
    return res.status(409).json({ error: 'You have already reviewed this order' });
  }

  let reviewId;
  db.exec('BEGIN');
  try {
    const info = db.prepare(`
      INSERT INTO reviews (order_id, customer_id, restaurant_id, rating, comment)
      VALUES (?, ?, ?, ?, ?)
    `).run(order.id, req.user.id, order.restaurant_id, numericRating, String(comment).trim());
    reviewId = Number(info.lastInsertRowid);

    const agg = db.prepare(`
      SELECT ROUND(AVG(rating), 2) AS avg_rating, COUNT(*) AS review_count
      FROM reviews
      WHERE restaurant_id = ?
    `).get(order.restaurant_id);

    db.prepare(`
      UPDATE restaurants
      SET avg_rating = ?, review_count = ?
      WHERE id = ?
    `).run(agg.avg_rating || 0, agg.review_count || 0, order.restaurant_id);

    createNotification(
      db,
      order.owner_id,
      'New Customer Review',
      `${req.user.name} rated ${order.restaurant_name} ${numericRating}/5 for Order #${order.id}.`,
      order.id
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(reviewId);
  res.status(201).json({ review });
});

router.get('/recent', (req, res) => {
  const db = getDb();
  const reviews = db.prepare(`
    SELECT rev.*, u.name AS customer_name, r.name AS restaurant_name, r.cuisine
    FROM reviews rev
    JOIN users u ON u.id = rev.customer_id
    JOIN restaurants r ON r.id = rev.restaurant_id
    WHERE r.is_approved = 1
    ORDER BY rev.created_at DESC, rev.id DESC
    LIMIT 12
  `).all();

  res.json({ reviews });
});

router.get('/restaurant/:restaurantId', (req, res) => {
  const db = getDb();
  const reviews = db.prepare(`
    SELECT rev.*, u.name AS customer_name
    FROM reviews rev
    JOIN users u ON u.id = rev.customer_id
    WHERE rev.restaurant_id = ?
    ORDER BY rev.created_at DESC
  `).all(req.params.restaurantId);

  res.json({ reviews });
});

module.exports = router;
