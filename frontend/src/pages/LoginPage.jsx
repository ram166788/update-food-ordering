import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@foodhub.com', pass: 'Demo@123' },
  { label: 'Restaurant Owner', email: 'spice@foodhub.com', pass: 'Demo@123' },
  { label: 'Delivery Partner', email: 'delivery@foodhub.com', pass: 'Demo@123' },
  { label: 'Admin', email: 'admin@foodhub.com', pass: 'Demo@123' }
];

function getLandingRoute(role) {
  if (role === 'restaurant') return '/restaurant-dashboard';
  if (role === 'delivery') return '/delivery-dashboard';
  if (role === 'admin') return '/admin-dashboard';
  return '/';
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(getLandingRoute(user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demo) => {
    setError('');
    setLoading(true);
    try {
      const user = await login(demo.email, demo.pass);
      navigate(getLandingRoute(user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container main-content">
      <div className="card card-pad auth-box">
        <h2 style={{ marginTop: 0 }}>Login to FoodHub</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Sign in to order food, manage your restaurant, deliver orders, or open the admin panel.
        </p>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="input"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="input"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: 8 }}>
            Quick Demo Accounts (Password: Demo@123)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {DEMO_ACCOUNTS.map((d) => (
              <button
                key={d.email}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => quickLogin(d)}
                disabled={loading}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <p style={{ marginTop: 18, marginBottom: 0, textAlign: 'center', fontSize: '0.9rem' }}>
          New user? <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>Create an account</Link>
        </p>
      </div>
    </div>
  );
}
