import React, { useCallback, useEffect, useState } from 'react';
import apiClient from '../api/client';

const NEXT_STATUS_MAP = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

const STATUS_LABELS = {
  booked: 'Booked',
  'in-transit': 'In-transit',
  'out-for-delivery': 'Out-for-delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function AgentPanel() {
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [cacheHeader, setCacheHeader] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyParcelId, setBusyParcelId] = useState(null);
  const [busyHubId, setBusyHubId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [parcelsRes, hubsRes] = await Promise.all([
        apiClient.get('/parcels'),
        apiClient.get('/hubs'),
      ]);
      setParcels(parcelsRes.data?.data || []);
      setHubs(hubsRes.data?.data || []);
      setCacheHeader(hubsRes.headers?.['x-cache'] || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Agent Panel data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleAdvanceStatus = async (parcel) => {
    const nextStatus = NEXT_STATUS_MAP[parcel.status];
    if (!nextStatus) return;

    setBusyParcelId(parcel._id);
    setError('');
    setNotice('');
    try {
      const res = await apiClient.patch(`/parcels/${parcel._id}/status`, {
        status: nextStatus,
      });
      const updated = res.data?.data;
      setParcels((prev) => prev.map((p) => (p._id === parcel._id ? updated : p)));
      setNotice(`Parcel ${parcel.trackingId} advanced to "${nextStatus}".`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update parcel status.');
    } finally {
      setBusyParcelId(null);
    }
  };

  const handleToggleHub = async (hub) => {
    setBusyHubId(hub._id);
    setError('');
    setNotice('');
    try {
      const res = await apiClient.patch(`/hubs/${hub._id}`, {
        isOperational: !hub.isOperational,
      });
      const updatedHub = res.data?.data;
      setHubs((prev) => prev.map((h) => (h._id === hub._id ? updatedHub : h)));
      setCacheHeader('INVALIDATED');
      setNotice(
        `Hub "${updatedHub.name}" marked ${
          updatedHub.isOperational ? 'Operational' : 'Non-Operational'
        } (cache cleared).`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update hub.');
    } finally {
      setBusyHubId(null);
    }
  };

  const refreshHubsOnly = async () => {
    try {
      const hubsRes = await apiClient.get('/hubs');
      setHubs(hubsRes.data?.data || []);
      setCacheHeader(hubsRes.headers?.['x-cache'] || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to refresh hubs.');
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>Agent Operations Panel</h1>
          <p>
            Advance shipments sequentially (booked → in-transit → out-for-delivery → delivered)
            and manage hub availability.
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={loadDashboard}>
          Refresh Data
        </button>
      </div>

      {error && <div className="form-alert form-alert-error">{error}</div>}
      {notice && <div className="form-alert form-alert-success">{notice}</div>}

      {loading ? (
        <div className="status-panel">
          <div className="spinner" aria-hidden="true" />
          <p>Loading shipments and hub controls...</p>
        </div>
      ) : (
        <div className="agent-sections">
          <div className="panel">
            <div className="section-heading">
              <h2>Hub Network Status</h2>
              <div className="section-actions">
                {cacheHeader && (
                  <span className="cache-pill">
                    X-Cache: <strong>{cacheHeader}</strong>
                  </span>
                )}
                <button type="button" className="btn btn-outline btn-sm" onClick={refreshHubsOnly}>
                  Test Hub Fetch
                </button>
              </div>
            </div>

            <div className="hub-grid">
              {hubs.map((hub) => (
                <div key={hub._id} className="hub-item">
                  <div>
                    <h3>{hub.name}</h3>
                    <p>
                      {hub.city} · PIN {hub.pincode}
                    </p>
                  </div>
                  <div className="hub-controls">
                    <span
                      className={`badge ${
                        hub.isOperational ? 'status-delivered' : 'status-cancelled'
                      }`}
                    >
                      {hub.isOperational ? 'Operational' : 'Non-Operational'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={busyHubId === hub._id}
                      onClick={() => handleToggleHub(hub)}
                    >
                      {busyHubId === hub._id
                        ? 'Updating...'
                        : hub.isOperational
                        ? 'Set Offline'
                        : 'Set Online'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="section-heading">
              <h2>All Active &amp; Historical Parcels ({parcels.length})</h2>
            </div>

            {parcels.length === 0 ? (
              <p className="muted-text">No parcels have been booked yet.</p>
            ) : (
              <div className="table-responsive">
                <table className="agent-table">
                  <thead>
                    <tr>
                      <th>Tracking ID</th>
                      <th>Customer</th>
                      <th>Route</th>
                      <th>Service &amp; Weight</th>
                      <th>Charge</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.map((parcel) => {
                      const nextStatus = NEXT_STATUS_MAP[parcel.status];
                      return (
                        <tr key={parcel._id}>
                          <td>
                            <strong>{parcel.trackingId}</strong>
                          </td>
                          <td>
                            <div>{parcel.customerId?.name || 'Customer'}</div>
                            <small className="muted-text">{parcel.customerId?.email}</small>
                          </td>
                          <td>
                            {parcel.originHubId?.city || 'Hub'} → {parcel.destinationCity}
                          </td>
                          <td>
                            {parcel.serviceType === 'express' && (
                              <span className="badge badge-express">EXPRESS</span>
                            )}{' '}
                            <span className="capitalize">{parcel.serviceType}</span> ·{' '}
                            {parcel.weightKg} kg
                          </td>
                          <td>₹{parcel.charge}</td>
                          <td>
                            <span className={`badge badge-status status-${parcel.status}`}>
                              {STATUS_LABELS[parcel.status] || parcel.status}
                            </span>
                          </td>
                          <td>
                            {nextStatus ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={busyParcelId === parcel._id}
                                onClick={() => handleAdvanceStatus(parcel)}
                              >
                                {busyParcelId === parcel._id
                                  ? 'Updating...'
                                  : `Mark ${STATUS_LABELS[nextStatus]}`}
                              </button>
                            ) : (
                              <span className="muted-text">Final state</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default AgentPanel;
