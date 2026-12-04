const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.DB_PATH = ':memory:';
const { createApp } = require('../src/server');
const { resetDbInstance } = require('../src/db');

let server;
let baseUrl;

async function api(path, options = {}, token = null) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
  const data = await res.json();
  return { status: res.status, data };
}

test.before(async () => {
  resetDbInstance();
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  resetDbInstance();
});

test('full online food ordering workflow (COD, delivery, notifications, reviews, admin)', async () => {
  // 1. Health check
  const health = await api('/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.paymentMode, 'COD');

  // 2. Register new customer
  const reg = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Neha Gupta',
      email: 'neha@example.com',
      password: 'Password123',
      role: 'customer',
      phone: '9988776655',
      address: '45 Rose Avenue'
    })
  });
  assert.equal(reg.status, 201);
  const customerToken = reg.data.token;

  // 3. Browse, search, and filter restaurants
  const allRest = await api('/restaurants');
  assert.equal(allRest.status, 200);
  assert.equal(allRest.data.restaurants.length, 8);

  const browse = await api('/restaurants?q=Paneer&vegOnly=true&minRating=4.5');
  assert.equal(browse.status, 200);
  assert.ok(browse.data.restaurants.length >= 1);
  const spiceRest = browse.data.restaurants[0];

  const dishesRes = await api('/restaurants/dishes?q=Biryani&maxPrice=400');
  assert.equal(dishesRes.status, 200);
  assert.ok(dishesRes.data.dishes.length >= 1);
  assert.ok(dishesRes.data.dishes[0].price >= 300);

  const recentRev = await api('/reviews/recent');
  assert.equal(recentRev.status, 200);
  assert.ok(recentRev.data.reviews.length >= 1);

  const detail = await api(`/restaurants/${spiceRest.id}`);
  assert.equal(detail.status, 200);
  assert.ok(detail.data.menu_items.length >= 8);
  const firstDish = detail.data.menu_items[0];

  // 4. Customer places COD order
  const orderRes = await api('/orders', {
    method: 'POST',
    body: JSON.stringify({
      restaurant_id: spiceRest.id,
      items: [{ menu_item_id: firstDish.id, quantity: 2 }],
      delivery_address: '45 Rose Avenue',
      contact_phone: '9988776655',
      notes: 'No onions'
    })
  }, customerToken);
  assert.equal(orderRes.status, 201);
  assert.equal(orderRes.data.order.payment_method, 'COD');
  assert.equal(orderRes.data.order.status, 'placed');
  const orderId = orderRes.data.order.id;

  // 5. Restaurant owner logs in, adds a menu item, and progresses order to ready_for_pickup
  const ownerLogin = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'spice@foodhub.com', password: 'Demo@123' })
  });
  assert.equal(ownerLogin.status, 200);
  const ownerToken = ownerLogin.data.token;

  const newItem = await api(`/restaurants/${spiceRest.id}/menu`, {
    method: 'POST',
    body: JSON.stringify({ name: 'Mango Lassi', category: 'Beverages', price: 120, is_veg: true })
  }, ownerToken);
  assert.equal(newItem.status, 201);

  for (const nextStatus of ['confirmed', 'preparing', 'ready_for_pickup']) {
    const step = await api(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus })
    }, ownerToken);
    assert.equal(step.status, 200);
    assert.equal(step.data.order.status, nextStatus);
  }

  // 6. Delivery partner claims and delivers the order
  const deliveryLogin = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'delivery@foodhub.com', password: 'Demo@123' })
  });
  assert.equal(deliveryLogin.status, 200);
  const deliveryToken = deliveryLogin.data.token;

  const avail = await api('/delivery/available', {}, deliveryToken);
  assert.equal(avail.status, 200);
  assert.ok(avail.data.orders.some((o) => o.id === orderId));

  const claim = await api(`/delivery/${orderId}/claim`, { method: 'POST' }, deliveryToken);
  assert.equal(claim.status, 200);
  assert.equal(claim.data.order.status, 'out_for_delivery');

  const delivered = await api(`/delivery/${orderId}/deliver`, { method: 'PATCH' }, deliveryToken);
  assert.equal(delivered.status, 200);
  assert.equal(delivered.data.order.status, 'delivered');

  // 7. Customer checks notifications and submits review
  const notifs = await api('/notifications', {}, customerToken);
  assert.equal(notifs.status, 200);
  assert.ok(notifs.data.unread_count >= 1);

  const review = await api('/reviews', {
    method: 'POST',
    body: JSON.stringify({ order_id: orderId, rating: 5, comment: 'Delicious and quick!' })
  }, customerToken);
  assert.equal(review.status, 201);

  // 8. Admin checks stats
  const adminLogin = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@foodhub.com', password: 'Demo@123' })
  });
  const stats = await api('/admin/stats', {}, adminLogin.data.token);
  assert.equal(stats.status, 200);
  assert.ok(stats.data.stats.orders >= 2);
});
