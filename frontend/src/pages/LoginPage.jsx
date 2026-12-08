import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function LoginPage() {
  const { isAuthenticated, user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'customer',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    const defaultTarget = user?.role === 'agent' ? '/agent' : '/parcels';
    return <Navigate to={location.state?.from || defaultTarget} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      let authenticatedUser;
      if (mode === 'login') {
        authenticatedUser = await login({
          email: form.email.trim(),
          password: form.password,
        });
      } else {
        authenticatedUser = await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: form.phone.trim(),
          role: form.role,
        });
      }

      const fallbackPath = authenticatedUser.role === 'agent' ? '/agent' : '/parcels';
      navigate(location.state?.from || fallbackPath, { replace: true });
    } catch (err) {
      const apiMessage = err.response?.data?.message;
      if (apiMessage) {
        setError(apiMessage);
      } else if (!err.response || err.response.status >= 500) {
        setError('Cannot reach the backend server (port 5000). Ensure backend/.env is configured and the backend is running.');
      } else {
        setError('Authentication failed. Please check your details and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-wrapper">
      <div className="auth-hero">
        <span className="hero-kicker">ITUE301 · SwiftParcel Courier Platform</span>
        <h1>Fast, transparent parcel booking &amp; live dispatch tracking.</h1>
        <p>
          Book standard or express shipments from operational city hubs, monitor delivery milestones,
          and manage hub routing in real time.
        </p>
        <div className="hero-metrics">
          <div className="metric-box">
            <strong>Standard</strong>
            <span>₹50 + ₹20/kg</span>
          </div>
          <div className="metric-box">
            <strong>Express (1.5x)</strong>
            <span>Priority Dispatch</span>
          </div>
          <div className="metric-box">
            <strong>SP Tracking</strong>
            <span>4-Stage Pipeline</span>
          </div>
        </div>
      </div>

      <div className="auth-card">
        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form-stack">
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  placeholder="Hari Bhavsar"
                  value={form.name}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone Number (10 digits)</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  pattern="\d{10}"
                  placeholder="9876543210"
                  value={form.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="role">Account Role</label>
                <select id="role" name="role" value={form.role} onChange={handleChange}>
                  <option value="customer">Customer</option>
                  <option value="agent">Logistics Agent</option>
                </select>
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder="hari@example.com"
              value={form.email}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={form.password}
              onChange={handleChange}
            />
          </div>

          {error && <div className="form-alert form-alert-error">{error}</div>}

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
              ? 'Sign In to SwiftParcel'
              : 'Create SwiftParcel Account'}
          </button>
        </form>
      </div>
    </section>
  );
}

export default LoginPage;
