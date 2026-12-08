import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={isAuthenticated ? '/parcels' : '/login'} className="navbar-brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-icon" aria-hidden="true">SP</span>
          <div>
            <span className="brand-name">SwiftParcel</span>
            <span className="brand-subtitle">Courier Logistics</span>
          </div>
        </Link>

        <button
          type="button"
          className="navbar-toggle"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? '✕' : '☰'}
        </button>

        <nav className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          {isAuthenticated ? (
            <>
              <NavLink
                to="/book"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                Book Parcel
              </NavLink>
              <NavLink
                to="/parcels"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                My Parcels
              </NavLink>
              {user?.role === 'agent' && (
                <NavLink
                  to="/agent"
                  className={({ isActive }) => `nav-link nav-link-agent ${isActive ? 'active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  Agent Panel
                </NavLink>
              )}

              <div className="navbar-user">
                <div className="user-meta">
                  <span className="user-name">{user?.name}</span>
                  <span className={`role-pill role-${user?.role}`}>{user?.role}</span>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            </>
          ) : (
            <NavLink
              to="/login"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              Sign In / Register
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}

export default NavBar;
