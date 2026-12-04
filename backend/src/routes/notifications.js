const express = require('express');
const { getDb } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Pollable in-app notifications (no WebSockets)
router.get('/', authenticate, (req, res) => {
  const db = getDb();
  const notifications = db.prepare(`
    SELECT *
    FROM notifications
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 40
  `).all(req.user.id);

  const unreadRow = db.prepare('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user.id);
  res.json({ notifications, unread_count: unreadRow.count });
});

router.patch('/read-all', authenticate, (req, res) => {
  const db = getDb();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0').run(req.user.id);
  res.json({ updated: true });
});

router.patch('/:id/read', authenticate, (req, res) => {
  const db = getDb();
  const result = db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Notification not found' });
  }
  res.json({ updated: true });
});

module.exports = router;
