import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="status-panel">
        <div className="spinner" aria-hidden="true" />
        <p>Verifying your SwiftParcel session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return (
      <section className="page-container">
        <div className="alert-card alert-error">
          <h2>Access Restricted</h2>
          <p>
            This section requires the <strong>{allowedRoles.join(' / ')}</strong> role. You are
            signed in as <strong>{user?.role}</strong>.
          </p>
        </div>
      </section>
    );
  }

  return children;
}

export default ProtectedRoute;
