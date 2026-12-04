import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiRequest } from '../api/client';

const QUICK_ROLES = [
  { role: 'customer', email: 'customer@foodhub.com', label: 'Customer (Orders & Reviews)', route: '/orders' },
  { role: 'restaurant', email: 'spice@foodhub.com', label: 'Restaurant (Food Menu Mgmt)', route: '/restaurant-dashboard' },
  { role: 'delivery', email: 'delivery@foodhub.com', label: 'Delivery Management', route: '/delivery-dashboard' },
  { role: 'admin', email: 'admin@foodhub.com', label: 'Admin Dashboard', route: '/admin-dashboard' }
];

export default function Navbar() {
  const { user, login, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  const loadNotifications = async () => {
    if (!user) return;
    try {
      const data = await apiRequest('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch {
      // ignore transient polling failure
    }
  };

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setNotifOpen(false);
      return;
    }
    loadNotifications();
    const timer = setInterval(loadNotifications, 12000);
    return () => clearInterval(timer);
  }, [user]);

  const markRead = async (id) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
      loadNotifications();
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      loadNotifications();
    } catch {
      // ignore
    }
  };

  const handleQuickRoleSwitch = async (e) => {
    const selectedRole = e.target.value;
    if (!selectedRole) return;
    const cfg = QUICK_ROLES.find((r) => r.role === selectedRole);
    if (!cfg) return;

    if (user?.role === cfg.role) {
      navigate(cfg.route);
      return;
    }

    setSwitching(true);
    try {
      await login(cfg.email, 'Demo@123');
      navigate(cfg.route);
    } catch (err) {
      alert(err.message);
    } finally {
      setSwitching(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">🍽</span>
          <span>FoodHub</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
            Restaurants & Menu
          </NavLink>

          {(!user || user.role === 'customer') && (
            <NavLink to="/cart" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Cart {itemCount > 0 ? `(${itemCount})` : ''}
            </NavLink>
          )}

          {user?.role === 'customer' && (
            <NavLink to="/orders" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Order History
            </NavLink>
          )}

          {user?.role === 'restaurant' && (
            <NavLink to="/restaurant-dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Food Menu Mgmt
            </NavLink>
          )}

          {user?.role === 'delivery' && (
            <NavLink to="/delivery-dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Delivery Mgmt
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink to="/admin-dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Admin Dashboard
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          <select
            className="select"
            aria-label="Quick switch demo module"
            style={{ width: 'auto', padding: '6px 10px', fontSize: '0.83rem' }}
            value=""
            disabled={switching}
            onChange={handleQuickRoleSwitch}
          >
            <option value="">{switching ? 'Switching...' : '⚡ Open Module (Demo)'}</option>
            {QUICK_ROLES.map((r) => (
              <option key={r.role} value={r.role}>
                {r.label}
              </option>
            ))}
          </select>

          {user ? (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const next = !notifOpen;
                  setNotifOpen(next);
                  if (next) loadNotifications();
                }}
                title="In-app order notifications"
              >
                🔔 {unreadCount > 0 ? <span className="badge badge-amber">{unreadCount}</span> : 'Alerts'}
              </button>

              {notifOpen && (
                <div className="notif-dropdown">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 14px',
                      borderBottom: '1px solid var(--border)'
                    }}
                  >
                    <strong>Notifications</strong>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={loadNotifications}>
                        Refresh
                      </button>
                      {unreadCount > 0 && (
                        <button type="button" className="btn btn-outline btn-sm" onClick={markAllRead}>
                          Mark all read
                        </button>
                      )}
                    </div>
                  </div>
                  {notifications.length === 0 ? (
                    <div style={{ padding: 16, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`notif-item ${n.is_read ? '' : 'unread'}`}
                        onClick={() => !n.is_read && markRead(n.id)}
                        style={{ cursor: n.is_read ? 'default' : 'pointer' }}
                      >
                        <div style={{ fontWeight: 700 }}>{n.title}</div>
                        <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{n.message}</div>
                      </div>
                    ))
                  )}
                </div>
              )}

              <Link to="/profile" className="btn btn-outline btn-sm">
                {user.name.split(' ')[0]} ({user.role})
              </Link>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
