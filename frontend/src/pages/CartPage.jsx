import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';

export default function CartPage() {
  const { user } = useAuth();
  const { cart, updateQuantity, clearCart, subtotal, deliveryFee, total } = useCart();
  const navigate = useNavigate();

  const [address, setAddress] = useState(user?.address || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'customer') {
      setError('Please sign in with a customer account to place orders.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          restaurant_id: cart.restaurant.id,
          items: cart.items.map((i) => ({ menu_item_id: i.id, quantity: i.quantity })),
          delivery_address: address,
          contact_phone: phone,
          notes
        })
      });
      clearCart();
      navigate('/orders');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="container main-content">
        <div className="card card-pad" style={{ textAlign: 'center', padding: 40 }}>
          <h2 style={{ marginTop: 0 }}>Your Cart is Empty</h2>
          <p style={{ color: 'var(--text-muted)' }}>
            Explore restaurants and add delicious dishes to start an order.
          </p>
          <Link to="/" className="btn btn-primary">Browse Restaurants</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container main-content">
      <h1 style={{ marginTop: 0 }}>Shopping Cart & Checkout</h1>

      <div className="grid-2">
        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Ordering from</div>
              <h3 style={{ margin: 0 }}>{cart.restaurant?.name}</h3>
            </div>
            <button type="button" className="btn btn-danger btn-sm" onClick={clearCart}>
              Clear Cart
            </button>
          </div>

          {cart.items.map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 0',
                borderBottom: '1px solid var(--border)',
                gap: 12
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className={`veg-dot ${item.is_veg ? 'veg' : 'nonveg'}`} />
                  <strong>{item.name}</strong>
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  ₹{item.price} each
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="qty-box">
                  <button type="button" onClick={() => updateQuantity(item.id, -1)}>−</button>
                  <span>{item.quantity}</span>
                  <button type="button" onClick={() => updateQuantity(item.id, 1)}>+</button>
                </div>
                <strong style={{ minWidth: 55, textAlign: 'right' }}>
                  ₹{(item.price * item.quantity).toFixed(0)}
                </strong>
              </div>
            </div>
          ))}

          <div style={{ marginTop: 16, display: 'grid', gap: 6, fontSize: '0.95rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Item Subtotal</span>
              <span>₹{subtotal.toFixed(0)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Delivery Fee</span>
              <span>₹{deliveryFee.toFixed(0)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.1rem', borderTop: '1px solid var(--border)', paddingTop: 10 }}>
              <span>Total Payable (COD)</span>
              <span>₹{total.toFixed(0)}</span>
            </div>
          </div>
        </div>

        <div className="card card-pad">
          <h3 style={{ marginTop: 0 }}>Delivery Details</h3>
          {error && <div className="alert-error">{error}</div>}

          <form onSubmit={handleCheckout}>
            <div className="form-group">
              <label className="form-label">Delivery Address *</label>
              <textarea
                className="textarea"
                rows={3}
                required
                placeholder="House/Flat No., Street, Landmark, City"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Contact Phone</label>
              <input
                type="text"
                className="input"
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Order Notes (Optional)</label>
              <input
                type="text"
                className="input"
                placeholder="e.g., Less spicy, ring doorbell"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="alert-success" style={{ marginBottom: 16 }}>
              <strong>Payment Method:</strong> Cash on Delivery (COD) — Pay ₹{total.toFixed(0)} upon delivery.
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Placing Order...' : user ? `Place COD Order (₹${total.toFixed(0)})` : 'Login to Place Order'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
