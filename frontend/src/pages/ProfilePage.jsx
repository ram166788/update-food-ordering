import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setStatus('');
    setError('');
    try {
      await updateProfile({ name, phone, address });
      setStatus('Profile updated successfully.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container main-content">
      <div className="card card-pad auth-box">
        <h2 style={{ marginTop: 0 }}>My Profile</h2>
        <div style={{ marginBottom: 14, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Email: <strong>{user?.email}</strong> • Role: <span className="badge badge-amber">{user?.role}</span>
        </div>

        {status && <div className="alert-success">{status}</div>}
        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input type="text" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input type="text" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Default Delivery Address</label>
            <textarea className="textarea" rows={3} value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Save Changes
          </button>
        </form>
      </div>
    </div>
  );
}
