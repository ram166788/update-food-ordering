import React, { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [tab, setTab] = useState('restaurants');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = async () => {
    try {
      const [s, u, r, o, rev] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest('/admin/users'),
        apiRequest('/admin/restaurants'),
        apiRequest('/admin/orders'),
        apiRequest('/admin/reviews')
      ]);
      setStats(s.stats);
      setUsers(u.users || []);
      setRestaurants(r.restaurants || []);
      setOrders(o.orders || []);
      setReviews(rev.reviews || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const q = search.trim().toLowerCase();

  const filteredRestaurants = useMemo(
    () => restaurants.filter((r) => !q || r.name.toLowerCase().includes(q) || r.cuisine.toLowerCase().includes(q) || r.owner_name.toLowerCase().includes(q)),
    [restaurants, q]
  );

  const filteredUsers = useMemo(
    () => users.filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.role.toLowerCase().includes(q)),
    [users, q]
  );

  const filteredOrders = useMemo(
    () => orders.filter((o) => !q || String(o.id).includes(q) || o.customer_name.toLowerCase().includes(q) || o.restaurant_name.toLowerCase().includes(q) || o.status.toLowerCase().includes(q)),
    [orders, q]
  );

  const filteredReviews = useMemo(
    () => reviews.filter((rev) => !q || rev.restaurant_name.toLowerCase().includes(q) || rev.customer_name.toLowerCase().includes(q) || (rev.comment || '').toLowerCase().includes(q)),
    [reviews, q]
  );

  const toggleRestaurantApproval = async (rest) => {
    try {
      await apiRequest(`/admin/restaurants/${rest.id}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ is_approved: !rest.is_approved })
      });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleUserActive = async (u) => {
    try {
      await apiRequest(`/admin/users/${u.id}/toggle`, { method: 'PATCH' });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteReview = async (revId) => {
    if (!window.confirm('Remove this customer review?')) return;
    try {
      await apiRequest(`/admin/reviews/${revId}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <div className="container main-content">Loading admin dashboard...</div>;

  return (
    <div className="container main-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <h1 style={{ margin: 0 }}>Admin Dashboard</h1>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadAll}>↻ Refresh</button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{stats.users}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Restaurants</div>
            <div className="stat-value">{stats.restaurants}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Orders</div>
            <div className="stat-value">{stats.orders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Active Orders</div>
            <div className="stat-value">{stats.active_orders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Delivered COD Revenue</div>
            <div className="stat-value">₹{Number(stats.delivered_revenue || 0).toFixed(0)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Customer Reviews</div>
            <div className="stat-value">{stats.reviews}</div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'center' }}>
        <div className="chip-row" style={{ marginBottom: 0 }}>
          <button type="button" className={`chip ${tab === 'restaurants' ? 'active' : ''}`} onClick={() => setTab('restaurants')}>
            Restaurants ({restaurants.length})
          </button>
          <button type="button" className={`chip ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
            Users ({users.length})
          </button>
          <button type="button" className={`chip ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
            All Orders ({orders.length})
          </button>
          <button type="button" className={`chip ${tab === 'reviews' ? 'active' : ''}`} onClick={() => setTab('reviews')}>
            Ratings & Reviews ({reviews.length})
          </button>
        </div>

        <input
          type="search"
          className="input"
          style={{ width: 260 }}
          placeholder={`Search ${tab}...`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="card card-pad table-wrap">
        {tab === 'restaurants' && (
          <table>
            <thead>
              <tr>
                <th>Restaurant</th>
                <th>Cuisine</th>
                <th>Owner</th>
                <th>Delivery Fee</th>
                <th>Rating</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRestaurants.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.name}</strong></td>
                  <td>{r.cuisine}</td>
                  <td>{r.owner_name} ({r.owner_email})</td>
                  <td>₹{Number(r.delivery_fee).toFixed(0)}</td>
                  <td>★ {Number(r.avg_rating || 0).toFixed(1)} ({r.review_count})</td>
                  <td>
                    <span className={`badge ${r.is_approved ? 'badge-green' : 'badge-red'}`}>
                      {r.is_approved ? 'Approved' : 'Suspended'}
                    </span>
                  </td>
                  <td>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleRestaurantApproval(r)}>
                      {r.is_approved ? 'Suspend' : 'Approve'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'users' && (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.name}</strong></td>
                  <td>{u.email}</td>
                  <td><span className="badge badge-blue">{u.role}</span></td>
                  <td>{u.phone || '—'}</td>
                  <td>
                    <span className={`badge ${u.is_active ? 'badge-green' : 'badge-red'}`}>
                      {u.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td>
                    {u.role !== 'admin' ? (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleUserActive(u)}>
                        {u.is_active ? 'Disable' : 'Activate'}
                      </button>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>Protected</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'orders' && (
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Restaurant</th>
                <th>Delivery Partner</th>
                <th>Total (COD)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((o) => (
                <tr key={o.id}>
                  <td><strong>#{o.id}</strong></td>
                  <td>{o.customer_name}</td>
                  <td>{o.restaurant_name}</td>
                  <td>{o.delivery_partner_name || 'Unassigned'}</td>
                  <td>₹{Number(o.total_amount).toFixed(0)}</td>
                  <td><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'reviews' && (
          <table>
            <thead>
              <tr>
                <th>Restaurant</th>
                <th>Customer</th>
                <th>Rating</th>
                <th>Comment</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredReviews.map((rev) => (
                <tr key={rev.id}>
                  <td><strong>{rev.restaurant_name}</strong></td>
                  <td>{rev.customer_name}</td>
                  <td><span className="badge badge-green">★ {rev.rating}/5</span></td>
                  <td>{rev.comment || '—'}</td>
                  <td>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteReview(rev.id)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
