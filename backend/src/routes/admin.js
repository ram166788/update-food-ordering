const express = require('express');
const { getDb } = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/stats', (req, res) => {
  const db = getDb();
  const usersCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  const restaurantsCount = db.prepare('SELECT COUNT(*) AS count FROM restaurants').get().count;
  const ordersCount = db.prepare('SELECT COUNT(*) AS count FROM orders').get().count;
  const activeOrdersCount = db.prepare("SELECT COUNT(*) AS count FROM orders WHERE status NOT IN ('delivered', 'cancelled')").get().count;
  const revenueRow = db.prepare("SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE status = 'delivered'").get();
  const reviewsCount = db.prepare('SELECT COUNT(*) AS count FROM reviews').get().count;

  res.json({
    stats: {
      users: usersCount,
      restaurants: restaurantsCount,
      orders: ordersCount,
      active_orders: activeOrdersCount,
      delivered_revenue: revenueRow.total,
      reviews: reviewsCount
    }
  });
});

router.get('/users', (req, res) => {
  const db = getDb();
  const users = db.prepare('SELECT id, name, email, role, phone, address, is_active, created_at FROM users ORDER BY id DESC').all();
  res.json({ users });
});

router.patch('/users/:id/toggle', (req, res) => {
  const db = getDb();
  const user = db.prepare('SELECT id, role, is_active FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role === 'admin') {
    return res.status(400).json({ error: 'Admin account cannot be deactivated' });
  }

  const nextState = user.is_active ? 0 : 1;
  db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(nextState, user.id);
  const updated = db.prepare('SELECT id, name, email, role, phone, address, is_active, created_at FROM users WHERE id = ?').get(user.id);
  res.json({ user: updated });
});

router.get('/restaurants', (req, res) => {
  const db = getDb();
  const restaurants = db.prepare(`
    SELECT r.*, u.name AS owner_name, u.email AS owner_email
    FROM restaurants r
    JOIN users u ON u.id = r.owner_id
    ORDER BY r.id DESC
  `).all();
  res.json({ restaurants });
});

router.patch('/restaurants/:id/approval', (req, res) => {
  const db = getDb();
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(req.params.id);
  if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });

  const nextApproved = req.body?.is_approved !== undefined ? (req.body.is_approved ? 1 : 0) : (restaurant.is_approved ? 0 : 1);
  db.prepare('UPDATE restaurants SET is_approved = ? WHERE id = ?').run(nextApproved, restaurant.id);
  const updated = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(restaurant.id);
  res.json({ restaurant: updated });
});

router.get('/orders', (req, res) => {
  const db = getDb();
  const orders = db.prepare(`
    SELECT o.*, r.name AS restaurant_name, c.name AS customer_name, dp.name AS delivery_partner_name
    FROM orders o
    JOIN restaurants r ON r.id = o.restaurant_id
    JOIN users c ON c.id = o.customer_id
    LEFT JOIN users dp ON dp.id = o.delivery_partner_id
    ORDER BY o.created_at DESC, o.id DESC
  `).all();
  res.json({ orders });
});

router.get('/reviews', (req, res) => {
  const db = getDb();
  const reviews = db.prepare(`
    SELECT rev.*, u.name AS customer_name, r.name AS restaurant_name
    FROM reviews rev
    JOIN users u ON u.id = rev.customer_id
    JOIN restaurants r ON r.id = rev.restaurant_id
    ORDER BY rev.created_at DESC, rev.id DESC
  `).all();
  res.json({ reviews });
});

router.delete('/reviews/:id', (req, res) => {
  const db = getDb();
  const rev = db.prepare('SELECT * FROM reviews WHERE id = ?').get(req.params.id);
  if (!rev) return res.status(404).json({ error: 'Review not found' });

  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM reviews WHERE id = ?').run(rev.id);
    const agg = db.prepare(`
      SELECT COALESCE(ROUND(AVG(rating), 2), 0) AS avg_rating, COUNT(*) AS review_count
      FROM reviews
      WHERE restaurant_id = ?
    `).get(rev.restaurant_id);
    db.prepare('UPDATE restaurants SET avg_rating = ?, review_count = ? WHERE id = ?').run(
      agg.avg_rating,
      agg.review_count,
      rev.restaurant_id
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({ deleted: true });
});

module.exports = router;
