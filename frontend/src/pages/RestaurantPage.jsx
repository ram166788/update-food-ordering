import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const ITEM_FALLBACK = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';

export default function RestaurantPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { cart, addItem, updateQuantity, itemCount, total } = useCart();

  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [menuQuery, setMenuQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [activeTab, setActiveTab] = useState('menu');

  useEffect(() => {
    setLoading(true);
    apiRequest(`/restaurants/${id}`)
      .then((data) => {
        setRestaurant(data.restaurant);
        setMenuItems(data.menu_items || []);
        setReviews(data.reviews || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (vegOnly && !item.is_veg) return false;
      if (menuQuery.trim()) {
        const q = menuQuery.trim().toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q) ||
          (item.category || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [menuItems, vegOnly, menuQuery]);

  const groupedByCategory = useMemo(() => {
    const groups = {};
    for (const item of filteredItems) {
      const cat = item.category || 'Specials';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(item);
    }
    return groups;
  }, [filteredItems]);

  const getCartQty = (menuItemId) => {
    const found = cart.items.find((i) => i.id === menuItemId);
    return found ? found.quantity : 0;
  };

  if (loading) return <div className="container main-content">Loading restaurant menu...</div>;
  if (error) return <div className="container main-content"><div className="alert-error">{error}</div></div>;
  if (!restaurant) return null;

  const canOrder = !user || user.role === 'customer';

  return (
    <div className="container main-content">
      <div style={{ marginBottom: 14 }}>
        <Link to="/" className="btn btn-outline btn-sm">← Back to Restaurants</Link>
      </div>

      <div className="card card-pad" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16, alignItems: 'center' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0 }}>{restaurant.name}</h1>
              <span className={`badge ${restaurant.is_open ? 'badge-green' : 'badge-red'}`}>
                {restaurant.is_open ? 'Open Now' : 'Closed'}
              </span>
            </div>
            <p style={{ margin: '6px 0', color: 'var(--text-muted)' }}>
              {restaurant.cuisine} • {restaurant.address}
            </p>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              {restaurant.description}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <div className="stat-card" style={{ padding: '10px 14px' }}>
              <div className="stat-label">Rating</div>
              <div style={{ fontWeight: 800 }}>★ {Number(restaurant.avg_rating || 0).toFixed(1)} ({restaurant.review_count})</div>
            </div>
            <div className="stat-card" style={{ padding: '10px 14px' }}>
              <div className="stat-label">Delivery</div>
              <div style={{ fontWeight: 800 }}>{restaurant.delivery_time_mins} mins • ₹{restaurant.delivery_fee}</div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`chip ${activeTab === 'menu' ? 'active' : ''}`}
            onClick={() => setActiveTab('menu')}
          >
            Menu ({menuItems.length})
          </button>
          <button
            type="button"
            className={`chip ${activeTab === 'reviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('reviews')}
          >
            Reviews ({reviews.length})
          </button>
        </div>

        {activeTab === 'menu' && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="search"
              className="input"
              style={{ width: 230 }}
              placeholder="Filter menu items..."
              value={menuQuery}
              onChange={(e) => setMenuQuery(e.target.value)}
            />
            <label className="btn btn-outline btn-sm" style={{ gap: 6 }}>
              <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} />
              Veg Only
            </label>
          </div>
        )}
      </div>

      {activeTab === 'menu' ? (
        Object.keys(groupedByCategory).length === 0 ? (
          <div className="card card-pad">No menu items match your filter.</div>
        ) : (
          Object.entries(groupedByCategory).map(([category, items]) => (
            <div key={category} className="card" style={{ marginBottom: 20 }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', fontWeight: 800, fontSize: '1.05rem' }}>
                {category}
              </div>
              {items.map((item) => {
                const qty = getCartQty(item.id);
                return (
                  <div key={item.id} className="menu-item-card">
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className={`veg-dot ${item.is_veg ? 'veg' : 'nonveg'}`} title={item.is_veg ? 'Veg' : 'Non-Veg'} />
                        <strong>{item.name}</strong>
                        {!item.is_available && <span className="badge badge-gray">Unavailable</span>}
                      </div>
                      <div style={{ fontWeight: 700, marginTop: 4 }}>₹{Number(item.price).toFixed(0)}</div>
                      <p style={{ margin: '6px 0 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                        {item.description}
                      </p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                      <img
                        src={item.image_url || ITEM_FALLBACK}
                        alt={item.name}
                        className="menu-thumb"
                        onError={(e) => {
                          e.currentTarget.src = ITEM_FALLBACK;
                        }}
                      />
                      {canOrder && restaurant.is_open && item.is_available ? (
                        qty > 0 ? (
                          <div className="qty-box">
                            <button type="button" onClick={() => updateQuantity(item.id, -1)}>−</button>
                            <span>{qty}</span>
                            <button type="button" onClick={() => updateQuantity(item.id, 1)}>+</button>
                          </div>
                        ) : (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => addItem(restaurant, item)}>
                            + Add
                          </button>
                        )
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ))
        )
      ) : (
        <div className="card card-pad">
          <h3 style={{ marginTop: 0 }}>Customer Ratings & Reviews</h3>
          {reviews.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No reviews yet for this restaurant.</p>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{rev.customer_name}</strong>
                  <span className="badge badge-green">★ {rev.rating}/5</span>
                </div>
                {rev.comment && <p style={{ margin: '6px 0 0', color: 'var(--text-muted)' }}>{rev.comment}</p>}
              </div>
            ))
          )}
        </div>
      )}

      {itemCount > 0 && canOrder && (
        <div
          className="card card-pad"
          style={{
            position: 'sticky',
            bottom: 16,
            marginTop: 20,
            background: 'var(--text)',
            color: '#fff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <div>
            <strong>{itemCount} item{itemCount > 1 ? 's' : ''} in cart</strong> • Total ₹{total.toFixed(0)} (Cash on Delivery)
          </div>
          <Link to="/cart" className="btn btn-primary btn-sm">
            Proceed to Cart →
          </Link>
        </div>
      )}
    </div>
  );
}
