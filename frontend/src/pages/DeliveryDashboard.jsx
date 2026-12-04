import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function DeliveryDashboard() {
  const [available, setAvailable] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDeliveries = async () => {
    try {
      const [availData, myData] = await Promise.all([
        apiRequest('/delivery/available'),
        apiRequest('/delivery/my')
      ]);
      setAvailable(availData.orders || []);
      setMyOrders(myData.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeliveries();
    const timer = setInterval(loadDeliveries, 12000);
    return () => clearInterval(timer);
  }, []);

  const claimOrder = async (orderId) => {
    try {
      await apiRequest(`/delivery/${orderId}/claim`, { method: 'POST' });
      loadDeliveries();
    } catch (err) {
      alert(err.message);
    }
  };

  const markDelivered = async (orderId) => {
    try {
      await apiRequest(`/delivery/${orderId}/deliver`, { method: 'PATCH' });
      loadDeliveries();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <div className="container main-content">Loading delivery management panel...</div>;

  const activeDeliveries = myOrders.filter((o) => o.status === 'out_for_delivery');
  const completedDeliveries = myOrders.filter((o) => o.status === 'delivered');
  const totalCodCollected = completedDeliveries.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  return (
    <div className="container main-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <h1 style={{ margin: 0 }}>Delivery Management</h1>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadDeliveries}>↻ Refresh</button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Available Pickups</div>
          <div className="stat-value">{available.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Deliveries</div>
          <div className="stat-value">{activeDeliveries.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Deliveries</div>
          <div className="stat-value">{completedDeliveries.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">COD Cash Collected</div>
          <div className="stat-value">₹{totalCodCollected.toFixed(0)}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card card-pad">
          <h3 style={{ marginTop: 0 }}>Ready for Pickup ({available.length})</h3>
          {available.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No orders waiting for pickup right now.</p>
          ) : (
            available.map((o) => (
              <div key={o.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>Order #{o.id} — {o.restaurant_name}</strong>
                  <span className="badge badge-amber">Collect COD ₹{o.total_amount}</span>
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: '6px 0' }}>
                  Pickup: {o.restaurant_address}
                  <br />
                  Drop-off: {o.delivery_address} ({o.customer_name})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  {(o.items || []).map((it) => (
                    <span key={it.id} className="badge badge-gray">{it.quantity}× {it.item_name}</span>
                  ))}
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => claimOrder(o.id)}>
                  Accept & Pick Up Order
                </button>
              </div>
            ))
          )}
        </div>

        <div className="card card-pad">
          <h3 style={{ marginTop: 0 }}>My Assigned Deliveries ({myOrders.length})</h3>
          {myOrders.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>Accept a pickup order to begin delivering.</p>
          ) : (
            myOrders.map((o) => (
              <div key={o.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>Order #{o.id} — {o.restaurant_name}</strong>
                  <StatusBadge status={o.status} />
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: '6px 0' }}>
                  Customer: {o.customer_name} • Phone: {o.contact_phone || o.customer_phone}
                  <br />
                  Address: {o.delivery_address}
                  <br />
                  COD Amount: <strong>₹{o.total_amount}</strong>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  {(o.items || []).map((it) => (
                    <span key={it.id} className="badge badge-gray">{it.quantity}× {it.item_name}</span>
                  ))}
                </div>
                {o.status === 'out_for_delivery' && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => markDelivered(o.id)}>
                    ✓ Mark Delivered (Cash Collected)
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
