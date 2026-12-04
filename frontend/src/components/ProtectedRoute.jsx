import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="container main-content">Loading session...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="container main-content">
        <div className="card card-pad">
          <h2>Access Restricted</h2>
          <p>Your account role ({user.role}) does not have access to this page.</p>
        </div>
      </div>
    );
  }

  return children;
}
