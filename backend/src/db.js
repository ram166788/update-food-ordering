const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { DB_PATH } = require('./config');
const { hashPassword } = require('./utils/security');
const { ensureCatalogSeeded } = require('./seedCatalog');

let dbInstance = null;

function getDb(dbPath = DB_PATH) {
  if (dbInstance) return dbInstance;

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');
  initSchema(db);
  seedIfEmpty(db);
  ensureCatalogSeeded(db);
  dbInstance = db;
  return dbInstance;
}

function resetDbInstance() {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      // ignore close errors
    }
    dbInstance = null;
  }
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('customer', 'restaurant', 'delivery', 'admin')),
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS restaurants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      cuisine TEXT NOT NULL,
      description TEXT DEFAULT '',
      address TEXT NOT NULL,
      phone TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      delivery_time_mins INTEGER NOT NULL DEFAULT 30,
      delivery_fee REAL NOT NULL DEFAULT 30,
      is_open INTEGER NOT NULL DEFAULT 1,
      is_approved INTEGER NOT NULL DEFAULT 1,
      avg_rating REAL NOT NULL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      restaurant_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Main Course',
      price REAL NOT NULL CHECK(price >= 0),
      is_veg INTEGER NOT NULL DEFAULT 1,
      is_available INTEGER NOT NULL DEFAULT 1,
      image_url TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      restaurant_id INTEGER NOT NULL,
      delivery_partner_id INTEGER,
      status TEXT NOT NULL DEFAULT 'placed'
        CHECK(status IN ('placed', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled')),
      payment_method TEXT NOT NULL DEFAULT 'COD',
      subtotal REAL NOT NULL,
      delivery_fee REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      delivery_address TEXT NOT NULL,
      contact_phone TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES users(id),
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id),
      FOREIGN KEY (delivery_partner_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      menu_item_id INTEGER,
      item_name TEXT NOT NULL,
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL,
      restaurant_id INTEGER NOT NULL,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      comment TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (customer_id) REFERENCES users(id),
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      order_id INTEGER,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS schema_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_restaurants_cuisine ON restaurants(cuisine);
    CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON menu_items(restaurant_id);
    CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
    CREATE INDEX IF NOT EXISTS idx_orders_restaurant ON orders(restaurant_id);
    CREATE INDEX IF NOT EXISTS idx_orders_delivery ON orders(delivery_partner_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
  `);
}

function seedIfEmpty(db) {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (existing.count > 0) return;

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, phone, address)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const demoPass = hashPassword('Demo@123');

  const adminId = Number(insertUser.run('Platform Admin', 'admin@foodhub.com', demoPass, 'admin', '9000000001', 'HQ Tower, Sector 18').lastInsertRowid);
  const customerId = Number(insertUser.run('Aarav Sharma', 'customer@foodhub.com', demoPass, 'customer', '9876543210', '221B Green Park, New Delhi').lastInsertRowid);
  const deliveryId = Number(insertUser.run('Rohan Verma', 'delivery@foodhub.com', demoPass, 'delivery', '9811122233', 'Hub Station East').lastInsertRowid);

  const restaurantIds = ensureCatalogSeeded(db);
  const r1Id = restaurantIds['Spice Route Kitchen'];
  const r2Id = restaurantIds['Napoli Woodfire Pizzeria'];

  const findMenuItem = db.prepare('SELECT id, price FROM menu_items WHERE restaurant_id = ? AND name = ?');
  const paneerItem = findMenuItem.get(r1Id, 'Paneer Butter Masala');
  const naanItem = findMenuItem.get(r1Id, 'Garlic Naan (2 pcs)');
  const margheritaItem = findMenuItem.get(r2Id, 'Margherita Classica');
  const garlicBreadItem = findMenuItem.get(r2Id, 'Cheesy Garlic Bread');

  // Seed one delivered order + review + active ready_for_pickup order for immediate demo exploration
  const insertOrder = db.prepare(`
    INSERT INTO orders (customer_id, restaurant_id, delivery_partner_id, status, payment_method, subtotal, delivery_fee, total_amount, delivery_address, contact_phone, notes)
    VALUES (?, ?, ?, ?, 'COD', ?, ?, ?, ?, ?, ?)
  `);
  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (order_id, menu_item_id, item_name, unit_price, quantity)
    VALUES (?, ?, ?, ?, ?)
  `);

  const deliveredOrderId = Number(insertOrder.run(
    customerId, r1Id, deliveryId, 'delivered',
    350, 30, 380, '221B Green Park, New Delhi', '9876543210', 'Ring the doorbell once'
  ).lastInsertRowid);
  insertOrderItem.run(deliveredOrderId, paneerItem.id, 'Paneer Butter Masala', paneerItem.price, 1);
  insertOrderItem.run(deliveredOrderId, naanItem.id, 'Garlic Naan (2 pcs)', naanItem.price, 1);

  db.prepare(`
    INSERT INTO reviews (order_id, customer_id, restaurant_id, rating, comment)
    VALUES (?, ?, ?, ?, ?)
  `).run(deliveredOrderId, customerId, r1Id, 5, 'Hot, flavorful paneer and super soft naan! Fast delivery.');

  const readyOrderId = Number(insertOrder.run(
    customerId, r2Id, null, 'ready_for_pickup',
    440, 25, 465, '221B Green Park, New Delhi', '9876543210', 'Extra oregano packets please'
  ).lastInsertRowid);
  insertOrderItem.run(readyOrderId, margheritaItem.id, 'Margherita Classica', margheritaItem.price, 1);
  insertOrderItem.run(readyOrderId, garlicBreadItem.id, 'Cheesy Garlic Bread', garlicBreadItem.price, 1);

  db.prepare(`
    INSERT INTO notifications (user_id, order_id, title, message)
    VALUES (?, ?, ?, ?)
  `).run(customerId, readyOrderId, 'Order Ready for Pickup', `Order #${readyOrderId} from Napoli Woodfire Pizzeria is packed and waiting for a delivery partner.`);

  db.prepare(`
    INSERT INTO notifications (user_id, order_id, title, message)
    VALUES (?, ?, ?, ?)
  `).run(adminId, null, 'System Ready', 'FoodHub platform initialized with 8 active restaurants and demo accounts.');
}

module.exports = {
  getDb,
  resetDbInstance
};
