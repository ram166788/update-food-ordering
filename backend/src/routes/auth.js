const express = require('express');
const { getDb } = require('../db');
const { hashPassword, verifyPassword, signToken } = require('../utils/security');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post('/register', (req, res) => {
  const { name, email, password, role = 'customer', phone = '', address = '' } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const allowedRoles = ['customer', 'restaurant', 'delivery'];
  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ error: 'Role must be customer, restaurant, or delivery' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = hashPassword(password);
  const info = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, phone, address)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(String(name).trim(), normalizedEmail, passwordHash, role, String(phone).trim(), String(address).trim());

  const user = db.prepare('SELECT id, name, email, role, phone, address, created_at FROM users WHERE id = ?').get(Number(info.lastInsertRowid));
  const token = signToken(user);

  res.status(201).json({ user, token });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const db = getDb();
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).trim().toLowerCase());
  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (!userRow.is_active) {
    return res.status(403).json({ error: 'Account is deactivated. Contact support.' });
  }

  const user = {
    id: userRow.id,
    name: userRow.name,
    email: userRow.email,
    role: userRow.role,
    phone: userRow.phone,
    address: userRow.address
  };
  const token = signToken(user);

  res.json({ user, token });
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

router.put('/me', authenticate, (req, res) => {
  const { name, phone, address } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }

  const db = getDb();
  db.prepare(`
    UPDATE users
    SET name = ?, phone = ?, address = ?
    WHERE id = ?
  `).run(String(name).trim(), String(phone || '').trim(), String(address || '').trim(), req.user.id);

  const updated = db.prepare('SELECT id, name, email, role, phone, address, is_active FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: updated });
});

module.exports = router;
