const express = require('express');
const { getDb } = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Public: List approved restaurants with search, cuisine, veg-only, price, rating, and sorting
router.get('/', (req, res) => {
  const { q = '', cuisine = '', vegOnly = '', sort = 'rating', openOnly = '', minRating = '', maxPrice = '' } = req.query;
  const db = getDb();

  const conditions = ['r.is_approved = 1'];
  const params = [];

  if (cuisine && cuisine !== 'All') {
    conditions.push('LOWER(r.cuisine) = LOWER(?)');
    params.push(cuisine);
  }

  if (openOnly === 'true') {
    conditions.push('r.is_open = 1');
  }

  if (vegOnly === 'true') {
    conditions.push('EXISTS (SELECT 1 FROM menu_items m WHERE m.restaurant_id = r.id AND m.is_veg = 1 AND m.is_available = 1)');
  }

  if (minRating && Number(minRating) > 0) {
    conditions.push('r.avg_rating >= ?');
    params.push(Number(minRating));
  }

  if (maxPrice && Number(maxPrice) > 0) {
    conditions.push('EXISTS (SELECT 1 FROM menu_items m WHERE m.restaurant_id = r.id AND m.is_available = 1 AND m.price <= ?)');
    params.push(Number(maxPrice));
  }

  if (q && String(q).trim()) {
    const term = `%${String(q).trim().toLowerCase()}%`;
    conditions.push(`(
      LOWER(r.name) LIKE ?
      OR LOWER(r.cuisine) LIKE ?
      OR LOWER(r.description) LIKE ?
      OR EXISTS (
        SELECT 1 FROM menu_items m
        WHERE m.restaurant_id = r.id AND LOWER(m.name) LIKE ?
      )
    )`);
    params.push(term, term, term, term);
  }

  let orderBy = 'r.is_open DESC, r.avg_rating DESC, r.review_count DESC';
  if (sort === 'delivery_time') orderBy = 'r.is_open DESC, r.delivery_time_mins ASC';
  if (sort === 'delivery_fee') orderBy = 'r.is_open DESC, r.delivery_fee ASC';
  if (sort === 'name') orderBy = 'r.name ASC';

  const sql = `
    SELECT r.*, u.name AS owner_name,
      (SELECT COUNT(*) FROM menu_items m WHERE m.restaurant_id = r.id AND m.is_available = 1) AS available_items_count
    FROM restaurants r
    JOIN users u ON u.id = r.owner_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY ${orderBy}
  `;

  const restaurants = db.prepare(sql).all(...params);
  res.json({ restaurants });
});

// Public: Search and filter dishes across all approved restaurants
router.get('/dishes', (req, res) => {
  const { q = '', cuisine = '', vegOnly = '', minPrice = '', maxPrice = '', sort = 'rating' } = req.query;
  const db = getDb();

  const conditions = ['r.is_approved = 1', 'm.is_available = 1'];
  const params = [];

  if (cuisine && cuisine !== 'All') {
    conditions.push('LOWER(r.cuisine) = LOWER(?)');
    params.push(cuisine);
  }
  if (vegOnly === 'true') {
    conditions.push('m.is_veg = 1');
  }
  if (minPrice !== '' && Number(minPrice) >= 0) {
    conditions.push('m.price >= ?');
    params.push(Number(minPrice));
  }
  if (maxPrice !== '' && Number(maxPrice) > 0) {
    conditions.push('m.price <= ?');
    params.push(Number(maxPrice));
  }
  if (q && String(q).trim()) {
    const term = `%${String(q).trim().toLowerCase()}%`;
    conditions.push(`(
      LOWER(m.name) LIKE ?
      OR LOWER(m.description) LIKE ?
      OR LOWER(m.category) LIKE ?
      OR LOWER(r.name) LIKE ?
    )`);
    params.push(term, term, term, term);
  }

  let orderBy = 'r.avg_rating DESC, m.price ASC';
  if (sort === 'price_asc') orderBy = 'm.price ASC';
  if (sort === 'price_desc') orderBy = 'm.price DESC';

  const dishes = db.prepare(`
    SELECT m.*, r.name AS restaurant_name, r.cuisine, r.delivery_time_mins, r.delivery_fee, r.is_open, r.avg_rating
    FROM menu_items m
    JOIN restaurants r ON r.id = m.restaurant_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY ${orderBy}
    LIMIT 100
  `).all(...params);

  res.json({ dishes });
});

router.get('/cuisines', (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT DISTINCT cuisine FROM restaurants WHERE is_approved = 1 ORDER BY cuisine ASC').all();
  res.json({ cuisines: rows.map((r) => r.cuisine) });
});

// Restaurant owner: get own restaurant(s) + menu
router.get('/owner/my', authenticate, authorize('restaurant', 'admin'), (req, res) => {
  const db = getDb();
  const restaurants = db.prepare('SELECT * FROM restaurants WHERE owner_id = ? ORDER BY id DESC').all(req.user.id);
  const enriched = restaurants.map((r) => {
    const menuItems = db.prepare('SELECT * FROM menu_items WHERE restaurant_id = ? ORDER BY category ASC, id DESC').all(r.id);
    return { ...r, menu_items: menuItems };
  });
  res.json({ restaurants: enriched });
});

// Create a new restaurant (restaurant owner)
router.post('/', authenticate, authorize('restaurant', 'admin'), (req, res) => {
  const {
    name,
    cuisine,
    description = '',
    address,
    phone = '',
    image_url = '',
    delivery_time_mins = 30,
    delivery_fee = 30
  } = req.body || {};

  if (!name || !cuisine || !address) {
    return res.status(400).json({ error: 'Restaurant name, cuisine, and address are required' });
  }

  const db = getDb();
  const info = db.prepare(`
    INSERT INTO restaurants (owner_id, name, cuisine, description, address, phone, image_url, delivery_time_mins, delivery_fee, is_open, is_approved)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
  `).run(
    req.user.id,
    String(name).trim(),
    String(cuisine).trim(),
    String(description).trim(),
    String(address).trim(),
    String(phone).trim(),
    String(image_url).trim(),
    Math.max(10, Number(delivery_time_mins) || 30),
    Math.max(0, Number(delivery_fee) || 0)
  );

  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ restaurant });
});

// Update restaurant details
router.put('/:id', authenticate, authorize('restaurant', 'admin'), (req, res) => {
  const db = getDb();
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(req.params.id);
  if (!restaurant) {
    return res.status(404).json({ error: 'Restaurant not found' });
  }
  if (req.user.role !== 'admin' && restaurant.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized to edit this restaurant' });
  }

  const {
    name = restaurant.name,
    cuisine = restaurant.cuisine,
    description = restaurant.description,
    address = restaurant.address,
    phone = restaurant.phone,
    image_url = restaurant.image_url,
    delivery_time_mins = restaurant.delivery_time_mins,
    delivery_fee = restaurant.delivery_fee,
    is_open = restaurant.is_open
  } = req.body || {};

  db.prepare(`
    UPDATE restaurants
    SET name = ?, cuisine = ?, description = ?, address = ?, phone = ?, image_url = ?, delivery_time_mins = ?, delivery_fee = ?, is_open = ?
    WHERE id = ?
  `).run(
    String(name).trim(),
    String(cuisine).trim(),
    String(description).trim(),
    String(address).trim(),
    String(phone).trim(),
    String(image_url).trim(),
    Math.max(10, Number(delivery_time_mins) || 30),
    Math.max(0, Number(delivery_fee) || 0),
    is_open ? 1 : 0,
    restaurant.id
  );

  const updated = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(restaurant.id);
  res.json({ restaurant: updated });
});

// Public: Get single restaurant with menu items & reviews
router.get('/:id', (req, res) => {
  const db = getDb();
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(req.params.id);
  if (!restaurant || !restaurant.is_approved) {
    return res.status(404).json({ error: 'Restaurant not found' });
  }

  const menuItems = db.prepare('SELECT * FROM menu_items WHERE restaurant_id = ? ORDER BY category ASC, id ASC').all(restaurant.id);
  const reviews = db.prepare(`
    SELECT rev.*, u.name AS customer_name
    FROM reviews rev
    JOIN users u ON u.id = rev.customer_id
    WHERE rev.restaurant_id = ?
    ORDER BY rev.created_at DESC
  `).all(restaurant.id);

  res.json({ restaurant, menu_items: menuItems, reviews });
});

// Menu CRUD for restaurant owner
router.post('/:id/menu', authenticate, authorize('restaurant', 'admin'), (req, res) => {
  const db = getDb();
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(req.params.id);
  if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });
  if (req.user.role !== 'admin' && restaurant.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { name, description = '', category = 'Main Course', price, is_veg = true, is_available = true, image_url = '' } = req.body || {};
  if (!name || price === undefined || Number(price) < 0) {
    return res.status(400).json({ error: 'Valid item name and non-negative price are required' });
  }

  const info = db.prepare(`
    INSERT INTO menu_items (restaurant_id, name, description, category, price, is_veg, is_available, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    restaurant.id,
    String(name).trim(),
    String(description).trim(),
    String(category).trim() || 'Main Course',
    Number(price),
    is_veg ? 1 : 0,
    is_available ? 1 : 0,
    String(image_url).trim()
  );

  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ item });
});

router.put('/:id/menu/:itemId', authenticate, authorize('restaurant', 'admin'), (req, res) => {
  const db = getDb();
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(req.params.id);
  if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });
  if (req.user.role !== 'admin' && restaurant.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const item = db.prepare('SELECT * FROM menu_items WHERE id = ? AND restaurant_id = ?').get(req.params.itemId, restaurant.id);
  if (!item) return res.status(404).json({ error: 'Menu item not found' });

  const {
    name = item.name,
    description = item.description,
    category = item.category,
    price = item.price,
    is_veg = item.is_veg,
    is_available = item.is_available,
    image_url = item.image_url
  } = req.body || {};

  if (Number(price) < 0) {
    return res.status(400).json({ error: 'Price must be non-negative' });
  }

  db.prepare(`
    UPDATE menu_items
    SET name = ?, description = ?, category = ?, price = ?, is_veg = ?, is_available = ?, image_url = ?
    WHERE id = ?
  `).run(
    String(name).trim(),
    String(description).trim(),
    String(category).trim() || 'Main Course',
    Number(price),
    is_veg ? 1 : 0,
    is_available ? 1 : 0,
    String(image_url).trim(),
    item.id
  );

  const updated = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(item.id);
  res.json({ item: updated });
});

router.delete('/:id/menu/:itemId', authenticate, authorize('restaurant', 'admin'), (req, res) => {
  const db = getDb();
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(req.params.id);
  if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });
  if (req.user.role !== 'admin' && restaurant.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const result = db.prepare('DELETE FROM menu_items WHERE id = ? AND restaurant_id = ?').run(req.params.itemId, restaurant.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Menu item not found' });
  res.json({ deleted: true });
});

module.exports = router;
