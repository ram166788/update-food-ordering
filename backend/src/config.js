const path = require('path');

module.exports = {
  PORT: Number(process.env.PORT) || 5000,
  JWT_SECRET: process.env.JWT_SECRET || 'food-ordering-dev-secret-key-change-in-prod',
  JWT_EXPIRES_IN: '7d',
  DB_PATH: process.env.DB_PATH || path.join(__dirname, '..', 'data', 'food_ordering.db'),
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*'
};
