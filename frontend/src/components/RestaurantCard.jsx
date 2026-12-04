import React from 'react';
import { Link } from 'react-router-dom';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80';

export default function RestaurantCard({ restaurant }) {
  return (
    <Link to={`/restaurants/${restaurant.id}`} className="card rest-card">
      <div className="rest-img-wrap">
        <img
          className="rest-img"
          src={restaurant.image_url || FALLBACK_IMG}
          alt={restaurant.name}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMG;
          }}
        />
        {!restaurant.is_open && (
          <div className="rest-closed-overlay">CURRENTLY CLOSED</div>
        )}
      </div>

      <div className="rest-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{restaurant.name}</h3>
          <span className="badge badge-green">
            ★ {Number(restaurant.avg_rating || 0).toFixed(1)}
          </span>
        </div>

        <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          {restaurant.cuisine} • {restaurant.review_count || 0} reviews
        </div>

        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.86rem', flex: 1 }}>
          {restaurant.description || restaurant.address}
        </p>

        <div className="rest-meta" style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
          <span>⏱ {restaurant.delivery_time_mins} mins</span>
          <span>Delivery: ₹{Number(restaurant.delivery_fee || 0).toFixed(0)}</span>
          <span className={`badge ${restaurant.is_open ? 'badge-green' : 'badge-gray'}`}>
            {restaurant.is_open ? 'Open' : 'Closed'}
          </span>
        </div>
      </div>
    </Link>
  );
}
