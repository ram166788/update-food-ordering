import React, { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';
import StatusBadge from '../components/StatusBadge';

const STEP_FLOW = ['placed', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered'];

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadOrders = async () => {
    try {
      const data = await apiRequest('/orders/my');
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    const timer = setInterval(loadOrders, 12000);
    return () => clearInterval(timer);
  }, []);

  const filteredOrders = useMemo(() => {
    if (filterStatus === 'all') return orders;
    if (filterStatus === 'active') return orders.filter((o) => !['delivered', 'cancelled'].includes(o.status));
    return orders.filter((o) => o.status === filterStatus);
  }, [orders, filterStatus]);

  const handleCancel = async (orderId) => {
    try {
      await apiRequest(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' })
      });
      loadOrders();
    } catch (err) {
      alert(err.message);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmittingReview(true);
    try {
      await apiRequest('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          order_id: reviewTarget.id,
          rating: Number(rating),
          comment
        })
      });
      setReviewTarget(null);
      setComment('');
      setRating(5);
      loadOrders();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <div className="container main-content">Loading your orders...</div>;

  return (
    <div className="container main-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>Order History & Reviews</h1>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadOrders}>
          ↻ Refresh Status
        </button>
      </div>

      <div className="chip-row">
        {[
          { key: 'all', label: `All (${orders.length})` },
          { key: 'active', label: 'Active' },
          { key: 'delivered', label: 'Delivered' },
          { key: 'cancelled', label: 'Cancelled' }
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            className={`chip ${filterStatus === f.key ? 'active' : ''}`}
            onClick={() => setFilterStatus(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <div className="alert-error">{error}</div>}

      {filteredOrders.length === 0 ? (
        <div className="card card-pad">No orders match this filter.</div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {filteredOrders.map((order) => {
            const currentIdx = STEP_FLOW.indexOf(order.status);
            return (
              <div key={order.id} className="card card-pad">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <strong style={{ fontSize: '1.08rem' }}>Order #{order.id} — {order.restaurant_name}</strong>
                      <StatusBadge status={order.status} />
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      Placed on {order.created_at} • Payment: {order.payment_method} • Deliver to: {order.delivery_address}
                    </div>
                    {order.delivery_partner_name && (
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        Delivery Partner: {order.delivery_partner_name} ({order.delivery_partner_phone})
                      </div>
                    )}
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>₹{Number(order.total_amount).toFixed(0)}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      (Items ₹{order.subtotal} + Fee ₹{order.delivery_fee})
                    </div>
                  </div>
                </div>

                {order.status !== 'cancelled' && (
                  <div className="order-steps">
                    {STEP_FLOW.map((step, idx) => (
                      <span
                        key={step}
                        className={`order-step ${
                          idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : ''
                        }`}
                      >
                        {step.replaceAll('_', ' ')}
                      </span>
                    ))}
                  </div>
                )}

                <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: '0.9rem' }}>
                    {(order.items || []).map((it) => (
                      <span key={it.id} className="badge badge-gray">
                        {it.quantity}× {it.item_name} (₹{it.unit_price})
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  {order.status === 'placed' && (
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleCancel(order.id)}>
                      Cancel Order
                    </button>
                  )}

                  {order.status === 'delivered' && !order.review && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setReviewTarget(order);
                        setRating(5);
                        setComment('');
                      }}
                    >
                      ★ Rate & Review
                    </button>
                  )}

                  {order.review && (
                    <span className="badge badge-green">
                      Your Review: ★ {order.review.rating}/5 {order.review.comment ? `— "${order.review.comment}"` : ''}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {reviewTarget && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 style={{ marginTop: 0 }}>Rate {reviewTarget.restaurant_name}</h3>
            <form onSubmit={submitReview}>
              <div className="form-group">
                <label className="form-label">Rating</label>
                <select className="select" value={rating} onChange={(e) => setRating(e.target.value)}>
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Very Good</option>
                  <option value={3}>3 Stars — Good</option>
                  <option value={2}>2 Stars — Fair</option>
                  <option value={1}>1 Star — Poor</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Review Comment</label>
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="Share how the food taste, packaging, and delivery were..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setReviewTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
