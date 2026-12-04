import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import RestaurantCard from '../components/RestaurantCard';

const ITEM_FALLBACK = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';

export default function HomePage() {
  const { user, login } = useAuth();
  const { cart, addItem, updateQuantity } = useCart();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState('restaurants'); // 'restaurants' | 'dishes'
  const [restaurants, setRestaurants] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [recentReviews, setRecentReviews] = useState([]);
  const [cuisines, setCuisines] = useState([]);

  const [search, setSearch] = useState('');
  const [selectedCuisine, setSelectedCuisine] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const [priceRange, setPriceRange] = useState('all'); // 'all' | 'under250' | '250to400' | 'above400'
  const [minRating, setMinRating] = useState('');
  const [sort, setSort] = useState('rating');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/restaurants/cuisines')
      .then((data) => setCuisines(data.cuisines || []))
      .catch(() => {});
    apiRequest('/reviews/recent')
      .then((data) => setRecentReviews(data.reviews || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (selectedCuisine !== 'All') params.set('cuisine', selectedCuisine);
    if (vegOnly) params.set('vegOnly', 'true');

    if (viewMode === 'restaurants') {
      if (openOnly) params.set('openOnly', 'true');
      if (minRating) params.set('minRating', minRating);
      if (priceRange === 'under250') params.set('maxPrice', '250');
      if (priceRange === '250to400') params.set('maxPrice', '400');
      params.set('sort', sort);

      apiRequest(`/restaurants?${params.toString()}`)
        .then((data) => {
          if (active) setRestaurants(data.restaurants || []);
        })
        .catch((err) => {
          if (active) setError(err.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      if (priceRange === 'under250') params.set('maxPrice', '250');
      if (priceRange === '250to400') {
        params.set('minPrice', '250');
        params.set('maxPrice', '400');
      }
      if (priceRange === 'above400') params.set('minPrice', '400');
      if (sort === 'price_asc' || sort === 'price_desc') params.set('sort', sort);

      apiRequest(`/restaurants/dishes?${params.toString()}`)
        .then((data) => {
          if (active) setDishes(data.dishes || []);
        })
        .catch((err) => {
          if (active) setError(err.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, [viewMode, search, selectedCuisine, vegOnly, openOnly, priceRange, minRating, sort]);

  const openModuleAsDemo = async (role, email, route) => {
    if (user?.role === role) {
      navigate(route);
      return;
    }
    try {
      await login(email, 'Demo@123');
      navigate(route);
    } catch (err) {
      alert(err.message);
    }
  };

  const getCartQty = (dishId) => {
    const found = cart.items.find((i) => i.id === dishId);
    return found ? found.quantity : 0;
  };

  return (
    <div className="container main-content">
      <section className="hero">
        <div style={{ flex: '1 1 520px' }}>
          <span className="hero-badge">Cash on Delivery • 8 Restaurants • 57 Dishes</span>
          <h1>Fresh meals from top local kitchens, delivered to your door.</h1>
          <p>
            Search restaurants & dishes, filter by cuisine or price, manage shopping cart & COD checkout,
            track delivery, and switch directly into Restaurant Menu, Delivery, or Admin panels.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
            <Link to="/cart" className="btn btn-primary btn-sm">
              🛒 Shopping Cart
            </Link>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openModuleAsDemo('customer', 'customer@foodhub.com', '/orders')}
            >
              📦 Order History & Reviews
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openModuleAsDemo('restaurant', 'spice@foodhub.com', '/restaurant-dashboard')}
            >
              🍳 Food Menu Management
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openModuleAsDemo('delivery', 'delivery@foodhub.com', '/delivery-dashboard')}
            >
              🛵 Delivery Management
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openModuleAsDemo('admin', 'admin@foodhub.com', '/admin-dashboard')}
            >
              🛡 Admin Dashboard
            </button>
          </div>
        </div>
      </section>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`chip ${viewMode === 'restaurants' ? 'active' : ''}`}
            onClick={() => setViewMode('restaurants')}
          >
            Restaurants ({restaurants.length})
          </button>
          <button
            type="button"
            className={`chip ${viewMode === 'dishes' ? 'active' : ''}`}
            onClick={() => {
              setViewMode('dishes');
              if (sort !== 'price_asc' && sort !== 'price_desc') setSort('rating');
            }}
          >
            Explore All Dishes ({viewMode === 'dishes' ? dishes.length : '57+'})
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <input
            type="search"
            className="input"
            placeholder="Search restaurants, cuisines, or dishes (e.g., Biryani, Dosa, Burger, Cheesecake)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select className="select" style={{ width: 'auto', minWidth: 155 }} value={priceRange} onChange={(e) => setPriceRange(e.target.value)}>
          <option value="all">Price: Any</option>
          <option value="under250">Under ₹250</option>
          <option value="250to400">₹250 – ₹400</option>
          <option value="above400">Above ₹400</option>
        </select>

        {viewMode === 'restaurants' ? (
          <>
            <select className="select" style={{ width: 'auto', minWidth: 150 }} value={minRating} onChange={(e) => setMinRating(e.target.value)}>
              <option value="">Rating: All</option>
              <option value="4.5">4.5+ ★</option>
              <option value="4.0">4.0+ ★</option>
            </select>
            <select className="select" style={{ width: 'auto', minWidth: 170 }} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="rating">Sort: Top Rated</option>
              <option value="delivery_time">Sort: Fastest Delivery</option>
              <option value="delivery_fee">Sort: Lowest Fee</option>
              <option value="name">Sort: Name (A-Z)</option>
            </select>
            <label className="btn btn-outline btn-sm" style={{ gap: 8 }}>
              <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} />
              Open Now
            </label>
          </>
        ) : (
          <select className="select" style={{ width: 'auto', minWidth: 170 }} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="rating">Sort: Top Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        )}

        <label className="btn btn-outline btn-sm" style={{ gap: 8 }}>
          <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} />
          Veg Only
        </label>
      </div>

      <div className="chip-row">
        {['All', ...cuisines].map((c) => (
          <button
            key={c}
            type="button"
            className={`chip ${selectedCuisine === c ? 'active' : ''}`}
            onClick={() => setSelectedCuisine(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading {viewMode}...</p>
      ) : viewMode === 'restaurants' ? (
        restaurants.length === 0 ? (
          <div className="card card-pad">
            <h3 style={{ marginTop: 0 }}>No matching restaurants found</h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSearch('');
                setSelectedCuisine('All');
                setVegOnly(false);
                setOpenOnly(false);
                setPriceRange('all');
                setMinRating('');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid-3">
            {restaurants.map((rest) => (
              <RestaurantCard key={rest.id} restaurant={rest} />
            ))}
          </div>
        )
      ) : dishes.length === 0 ? (
        <div className="card card-pad">No dishes match your search and price filters.</div>
      ) : (
        <div className="grid-3">
          {dishes.map((dish) => {
            const qty = getCartQty(dish.id);
            const restObj = {
              id: dish.restaurant_id,
              name: dish.restaurant_name,
              delivery_fee: dish.delivery_fee
            };
            const canOrder = (!user || user.role === 'customer') && dish.is_open;
            return (
              <div key={dish.id} className="card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <img
                  src={dish.image_url || ITEM_FALLBACK}
                  alt={dish.name}
                  style={{ width: '100%', height: 155, objectFit: 'cover' }}
                  onError={(e) => {
                    e.currentTarget.src = ITEM_FALLBACK;
                  }}
                />
                <div style={{ padding: 15, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span className={`veg-dot ${dish.is_veg ? 'veg' : 'nonveg'}`} />
                      <strong>{dish.name}</strong>
                    </div>
                    <strong style={{ color: 'var(--primary)' }}>₹{Number(dish.price).toFixed(0)}</strong>
                  </div>
                  <Link to={`/restaurants/${dish.restaurant_id}`} style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {dish.restaurant_name} • {dish.cuisine} • ★ {Number(dish.avg_rating || 0).toFixed(1)}
                  </Link>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', flex: 1 }}>
                    {dish.description}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                    <span className="badge badge-gray">{dish.category}</span>
                    {canOrder ? (
                      qty > 0 ? (
                        <div className="qty-box">
                          <button type="button" onClick={() => updateQuantity(dish.id, -1)}>−</button>
                          <span>{qty}</span>
                          <button type="button" onClick={() => updateQuantity(dish.id, 1)}>+</button>
                        </div>
                      ) : (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => addItem(restObj, dish)}>
                          + Add to Cart
                        </button>
                      )
                    ) : (
                      <Link to={`/restaurants/${dish.restaurant_id}`} className="btn btn-outline btn-sm">
                        View Menu
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {recentReviews.length > 0 && (
        <section style={{ marginTop: 36 }}>
          <h2 style={{ marginBottom: 12 }}>Recent Customer Ratings & Reviews</h2>
          <div className="grid-3">
            {recentReviews.map((rev) => (
              <div key={rev.id} className="card card-pad">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong>{rev.restaurant_name}</strong>
                  <span className="badge badge-green">★ {rev.rating}/5</span>
                </div>
                <p style={{ margin: '4px 0 8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  "{rev.comment || 'Great food and timely delivery!'}"
                </p>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  — {rev.customer_name} • {rev.cuisine}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
