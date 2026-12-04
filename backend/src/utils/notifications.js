function createNotification(db, userId, title, message, orderId = null) {
  if (!userId) return;
  db.prepare(`
    INSERT INTO notifications (user_id, order_id, title, message)
    VALUES (?, ?, ?, ?)
  `).run(userId, orderId, title, message);
}

module.exports = { createNotification };
