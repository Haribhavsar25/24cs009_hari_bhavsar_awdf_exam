import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/client';
import ParcelCard from '../components/ParcelCard';

const STATUS_FILTERS = [
  { value: 'all', label: 'All Parcels' },
  { value: 'booked', label: 'Booked' },
  { value: 'in-transit', label: 'In-transit' },
  { value: 'out-for-delivery', label: 'Out-for-delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

function MyParcelsPage() {
  const [parcels, setParcels] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const fetchParcels = useCallback(async (selectedStatus) => {
    setLoading(true);
    setError('');
    try {
      const query = selectedStatus && selectedStatus !== 'all' ? `?status=${selectedStatus}` : '';
      const res = await apiClient.get(`/parcels/my${query}`);
      setParcels(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your parcels.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchParcels(statusFilter);
  }, [statusFilter, fetchParcels]);

  const handleCancelParcel = async (parcelId) => {
    setCancellingId(parcelId);
    setError('');
    setNotice('');
    try {
      const res = await apiClient.patch(`/parcels/${parcelId}/cancel`);
      const updated = res.data?.data;
      setParcels((prev) => {
        if (statusFilter !== 'all' && statusFilter !== 'cancelled') {
          return prev.filter((item) => item._id !== parcelId);
        }
        return prev.map((item) => (item._id === parcelId ? updated : item));
      });
      setNotice(`Parcel ${updated?.trackingId || ''} has been cancelled.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel parcel.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>My Parcels</h1>
          <p>Track shipment status, inspect charges, or cancel booked dispatches.</p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book New Parcel
        </Link>
      </div>

      <div className="filter-bar" role="group" aria-label="Filter parcels by status">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            className={`filter-chip ${statusFilter === filter.value ? 'active' : ''}`}
            onClick={() => setStatusFilter(filter.value)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {error && <div className="form-alert form-alert-error">{error}</div>}
      {notice && <div className="form-alert form-alert-success">{notice}</div>}

      {loading ? (
        <div className="status-panel">
          <div className="spinner" aria-hidden="true" />
          <p>Loading your parcel shipments...</p>
        </div>
      ) : parcels.length === 0 ? (
        <div className="empty-state">
          <h3>No parcels found</h3>
          <p>
            {statusFilter === 'all'
              ? 'You have not booked any parcels yet.'
              : `No parcels currently match the "${statusFilter}" status.`}
          </p>
          <Link to="/book" className="btn btn-primary">
            Book Your First Parcel
          </Link>
        </div>
      ) : (
        <div className="parcel-list">
          {parcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              parcel={parcel}
              onCancel={handleCancelParcel}
              cancellingId={cancellingId}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default MyParcelsPage;
