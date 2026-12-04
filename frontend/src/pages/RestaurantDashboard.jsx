import React, { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';
import StatusBadge from '../components/StatusBadge';

const EMPTY_ITEM = {
  name: '',
  description: '',
  category: 'Main Course',
  price: '',
  is_veg: true,
  is_available: true,
  image_url: ''
};

export default function RestaurantDashboard() {
  const [restaurants, setRestaurants] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState('menu');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Menu search & category filter
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCategory, setMenuCategory] = useState('All');

  // Create restaurant form
  const [newRest, setNewRest] = useState({
    name: '',
    cuisine: '',
    description: '',
    address: '',
    phone: '',
    delivery_time_mins: 30,
    delivery_fee: 45
  });

  // Restaurant profile edit form
  const [restEdit, setRestEdit] = useState(null);

  // Add/edit menu item form
  const [itemForm, setItemForm] = useState(EMPTY_ITEM);
  const [editingItemId, setEditingItemId] = useState(null);

  const loadData = async () => {
    try {
      const [restData, ordData] = await Promise.all([
        apiRequest('/restaurants/owner/my'),
        apiRequest('/orders/restaurant')
      ]);
      const list = restData.restaurants || [];
      setRestaurants(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
      }
      setOrders(ordData.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const activeRest = restaurants.find((r) => r.id === selectedId) || restaurants[0] || null;

  useEffect(() => {
    if (activeRest) {
      setRestEdit({
        name: activeRest.name,
        cuisine: activeRest.cuisine,
        description: activeRest.description || '',
        address: activeRest.address,
        phone: activeRest.phone || '',
        delivery_time_mins: activeRest.delivery_time_mins,
        delivery_fee: activeRest.delivery_fee
      });
    }
  }, [activeRest?.id]);

  const categories = useMemo(() => {
    const set = new Set((activeRest?.menu_items || []).map((i) => i.category));
    return ['All', ...Array.from(set)];
  }, [activeRest]);

  const filteredMenuItems = useMemo(() => {
    return (activeRest?.menu_items || []).filter((item) => {
      if (menuCategory !== 'All' && item.category !== menuCategory) return false;
      if (menuSearch.trim()) {
        const q = menuSearch.trim().toLowerCase();
        return item.name.toLowerCase().includes(q) || (item.description || '').toLowerCase().includes(q);
      }
      return true;
    });
  }, [activeRest, menuCategory, menuSearch]);

  const createRestaurant = async (e) => {
    e.preventDefault();
    try {
      const data = await apiRequest('/restaurants', {
        method: 'POST',
        body: JSON.stringify(newRest)
      });
      setSelectedId(data.restaurant.id);
      setNewRest({ name: '', cuisine: '', description: '', address: '', phone: '', delivery_time_mins: 30, delivery_fee: 45 });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const saveRestaurantSettings = async (e) => {
    e.preventDefault();
    if (!activeRest || !restEdit) return;
    try {
      await apiRequest(`/restaurants/${activeRest.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...restEdit,
          delivery_time_mins: Number(restEdit.delivery_time_mins),
          delivery_fee: Number(restEdit.delivery_fee)
        })
      });
      alert('Restaurant settings updated!');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleOpen = async (rest) => {
    try {
      await apiRequest(`/restaurants/${rest.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_open: !rest.is_open })
      });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const updateOrderStatus = async (orderId, nextStatus) => {
    try {
      await apiRequest(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const saveMenuItem = async (e) => {
    e.preventDefault();
    if (!activeRest) return;
    try {
      const payload = {
        ...itemForm,
        price: Number(itemForm.price),
        is_veg: Boolean(itemForm.is_veg),
        is_available: Boolean(itemForm.is_available)
      };
      if (editingItemId) {
        await apiRequest(`/restaurants/${activeRest.id}/menu/${editingItemId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest(`/restaurants/${activeRest.id}/menu`, {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      setItemForm(EMPTY_ITEM);
      setEditingItemId(null);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteMenuItem = async (itemId) => {
    if (!activeRest || !window.confirm('Delete this menu item?')) return;
    try {
      await apiRequest(`/restaurants/${activeRest.id}/menu/${itemId}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleItemAvailability = async (item) => {
    if (!activeRest) return;
    try {
      await apiRequest(`/restaurants/${activeRest.id}/menu/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_available: !item.is_available })
      });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <div className="container main-content">Loading food menu & restaurant panel...</div>;

  return (
    <div className="container main-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <h1 style={{ margin: 0 }}>Food Menu & Restaurant Management</h1>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadData}>↻ Refresh</button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {!activeRest ? (
        <div className="card card-pad auth-box">
          <h2 style={{ marginTop: 0 }}>Register Your Restaurant</h2>
          <form onSubmit={createRestaurant}>
            <div className="form-group">
              <label className="form-label">Restaurant Name *</label>
              <input className="input" required value={newRest.name} onChange={(e) => setNewRest({ ...newRest, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Cuisine *</label>
              <input className="input" required placeholder="e.g., North Indian, Italian" value={newRest.cuisine} onChange={(e) => setNewRest({ ...newRest, cuisine: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Address *</label>
              <input className="input" required value={newRest.address} onChange={(e) => setNewRest({ ...newRest, address: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="textarea" rows={2} value={newRest.description} onChange={(e) => setNewRest({ ...newRest, description: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Create Restaurant</button>
          </form>
        </div>
      ) : (
        <>
          <div className="card card-pad" style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 style={{ margin: 0 }}>{activeRest.name}</h2>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {activeRest.cuisine} • {activeRest.address} • Delivery ₹{activeRest.delivery_fee} • ★ {Number(activeRest.avg_rating || 0).toFixed(1)} ({activeRest.review_count} reviews)
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span className={`badge ${activeRest.is_open ? 'badge-green' : 'badge-red'}`}>
                {activeRest.is_open ? 'Accepting Orders' : 'Closed'}
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleOpen(activeRest)}>
                {activeRest.is_open ? 'Close Kitchen' : 'Open Kitchen'}
              </button>
            </div>
          </div>

          <div className="chip-row">
            <button type="button" className={`chip ${tab === 'menu' ? 'active' : ''}`} onClick={() => setTab('menu')}>
              Food Menu Management ({activeRest.menu_items?.length || 0})
            </button>
            <button type="button" className={`chip ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
              Incoming & Past Orders ({orders.length})
            </button>
            <button type="button" className={`chip ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
              Restaurant Details
            </button>
          </div>

          {tab === 'orders' ? (
            <div style={{ display: 'grid', gap: 14 }}>
              {orders.length === 0 ? (
                <div className="card card-pad">No orders received yet.</div>
              ) : (
                orders.map((order) => (
                  <div key={order.id} className="card card-pad">
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <strong>Order #{order.id}</strong>
                          <StatusBadge status={order.status} />
                          <span className="badge badge-gray">COD ₹{order.total_amount}</span>
                        </div>
                        <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: 4 }}>
                          Customer: {order.customer_name} ({order.contact_phone || order.customer_phone}) • {order.delivery_address}
                        </div>
                        {order.notes && (
                          <div style={{ fontSize: '0.84rem', color: 'var(--amber)' }}>Note: {order.notes}</div>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                        {order.status === 'placed' && (
                          <>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => updateOrderStatus(order.id, 'confirmed')}>
                              Confirm Order
                            </button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => updateOrderStatus(order.id, 'cancelled')}>
                              Reject
                            </button>
                          </>
                        )}
                        {order.status === 'confirmed' && (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => updateOrderStatus(order.id, 'preparing')}>
                            Start Preparing
                          </button>
                        )}
                        {order.status === 'preparing' && (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => updateOrderStatus(order.id, 'ready_for_pickup')}>
                            Mark Ready for Pickup
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {(order.items || []).map((it) => (
                        <span key={it.id} className="badge badge-gray">
                          {it.quantity}× {it.item_name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : tab === 'settings' && restEdit ? (
            <div className="card card-pad auth-box" style={{ margin: '0 auto' }}>
              <h3 style={{ marginTop: 0 }}>Edit Restaurant Information</h3>
              <form onSubmit={saveRestaurantSettings}>
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="input" required value={restEdit.name} onChange={(e) => setRestEdit({ ...restEdit, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Cuisine</label>
                  <input className="input" required value={restEdit.cuisine} onChange={(e) => setRestEdit({ ...restEdit, cuisine: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input className="input" required value={restEdit.address} onChange={(e) => setRestEdit({ ...restEdit, address: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Delivery Time (mins)</label>
                    <input type="number" className="input" min="10" value={restEdit.delivery_time_mins} onChange={(e) => setRestEdit({ ...restEdit, delivery_time_mins: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Delivery Fee (₹)</label>
                    <input type="number" className="input" min="0" value={restEdit.delivery_fee} onChange={(e) => setRestEdit({ ...restEdit, delivery_fee: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="textarea" rows={3} value={restEdit.description} onChange={(e) => setRestEdit({ ...restEdit, description: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Save Restaurant Details
                </button>
              </form>
            </div>
          ) : (
            <div className="grid-2">
              <div className="card card-pad">
                <h3 style={{ marginTop: 0 }}>{editingItemId ? 'Edit Menu Item' : 'Add New Menu Item'}</h3>
                <form onSubmit={saveMenuItem}>
                  <div className="form-group">
                    <label className="form-label">Dish Name *</label>
                    <input className="input" required value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <input className="input" required value={itemForm.category} onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Price (₹) *</label>
                    <input type="number" min="0" step="1" className="input" required value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea className="textarea" rows={2} value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Image URL (Optional)</label>
                    <input className="input" value={itemForm.image_url} onChange={(e) => setItemForm({ ...itemForm, image_url: e.target.value })} />
                  </div>
                  <div style={{ display: 'flex', gap: 16, marginBottom: 14 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input type="checkbox" checked={Boolean(itemForm.is_veg)} onChange={(e) => setItemForm({ ...itemForm, is_veg: e.target.checked })} />
                      Vegetarian
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input type="checkbox" checked={Boolean(itemForm.is_available)} onChange={(e) => setItemForm({ ...itemForm, is_available: e.target.checked })} />
                      Available
                    </label>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="submit" className="btn btn-primary">
                      {editingItemId ? 'Update Item' : 'Add Dish'}
                    </button>
                    {editingItemId && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          setEditingItemId(null);
                          setItemForm(EMPTY_ITEM);
                        }}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="card card-pad">
                <h3 style={{ marginTop: 0 }}>Current Menu ({filteredMenuItems.length})</h3>
                <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                  <input
                    type="search"
                    className="input"
                    style={{ flex: '1 1 160px' }}
                    placeholder="Search dishes..."
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                  />
                  <select className="select" style={{ width: 'auto' }} value={menuCategory} onChange={(e) => setMenuCategory(e.target.value)}>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {filteredMenuItems.map((item) => (
                  <div key={item.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className={`veg-dot ${item.is_veg ? 'veg' : 'nonveg'}`} />
                        <strong>{item.name}</strong>
                        <span className="badge badge-gray">{item.category}</span>
                      </div>
                      <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                        ₹{item.price} • {item.is_available ? 'In Stock' : 'Out of Stock'}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleItemAvailability(item)}>
                        {item.is_available ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditingItemId(item.id);
                          setItemForm({
                            name: item.name,
                            description: item.description || '',
                            category: item.category,
                            price: item.price,
                            is_veg: Boolean(item.is_veg),
                            is_available: Boolean(item.is_available),
                            image_url: item.image_url || ''
                          });
                        }}
                      >
                        Edit
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteMenuItem(item.id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
