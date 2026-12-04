const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { PORT, CORS_ORIGIN } = require('./config');
const { getDb } = require('./db');

const authRoutes = require('./routes/auth');
const restaurantRoutes = require('./routes/restaurants');
const orderRoutes = require('./routes/orders');
const deliveryRoutes = require('./routes/delivery');
const reviewRoutes = require('./routes/reviews');
const notificationRoutes = require('./routes/notifications');
const adminRoutes = require('./routes/admin');

function createApp() {
  getDb();

  const app = express();
  app.use(cors({ origin: CORS_ORIGIN }));
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'online-food-ordering-api', paymentMode: 'COD' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/restaurants', restaurantRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/delivery', deliveryRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  // Serve built React frontend as a single unified web app when frontend/dist exists
  const frontendDist = path.resolve(__dirname, '..', '..', 'frontend', 'dist');
  const indexHtml = path.join(frontendDist, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(frontendDist));
    app.get('*', (req, res) => {
      res.sendFile(indexHtml);
    });
  } else {
    app.use((req, res) => {
      res.status(404).json({
        error: 'Frontend build not found. Run "npm run build" in project root or use Vite dev server.'
      });
    });
  }

  app.use((err, req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

if (require.main === module) {
  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Online Food Ordering System (Single App) running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
