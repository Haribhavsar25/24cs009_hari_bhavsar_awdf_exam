import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';

const NEARBY_CITIES = new Set([
  'ahmedabad',
  'surat',
  'vadodara',
  'rajkot',
  'gandhinagar',
  'anand',
  'bharuch',
  'bhavnagar',
  'jamnagar',
]);

const REGIONAL_METROS = new Set([
  'mumbai',
  'pune',
  'nashik',
  'jaipur',
  'udaipur',
  'indore',
  'bhopal',
]);

const NATIONAL_METROS = new Set([
  'delhi',
  'new delhi',
  'bengaluru',
  'bangalore',
  'hyderabad',
  'chennai',
  'kolkata',
  'noida',
  'gurugram',
]);

function getDestinationFee(originCity, destinationCity) {
  const origin = String(originCity || '').trim().toLowerCase();
  const dest = String(destinationCity || '').trim().toLowerCase();

  if (!dest) {
    return { fee: 0, label: 'Enter city' };
  }
  if (dest === origin) {
    return { fee: 0, label: 'Same city (₹0)' };
  }
  if (NEARBY_CITIES.has(dest)) {
    return { fee: 30, label: 'Nearby zone (+₹30)' };
  }
  if (REGIONAL_METROS.has(dest)) {
    return { fee: 60, label: 'Regional metro (+₹60)' };
  }
  if (NATIONAL_METROS.has(dest)) {
    return { fee: 90, label: 'National metro (+₹90)' };
  }
  return { fee: 75, label: 'Outstation (+₹75)' };
}

function calculateEstimatedCharge(weightValue, serviceType, destinationFee) {
  const numericWeight = Number(weightValue);
  if (!weightValue || Number.isNaN(numericWeight) || numericWeight <= 0) {
    return 0;
  }
  const baseCharge = 50 + 20 * numericWeight + destinationFee;
  const finalCharge = serviceType === 'express' ? baseCharge * 1.5 : baseCharge;
  return Math.round(finalCharge);
}

function BookParcelPage() {
  const navigate = useNavigate();
  const [hubs, setHubs] = useState([]);
  const [hubCacheStatus, setHubCacheStatus] = useState('');
  const [loadingHubs, setLoadingHubs] = useState(true);

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('2.5');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successInfo, setSuccessInfo] = useState(null);

  useEffect(() => {
    let active = true;

    async function fetchHubs() {
      try {
        const res = await apiClient.get('/hubs');
        if (!active) return;
        const list = res.data?.data || [];
        setHubs(list);
        const cacheHeader = res.headers?.['x-cache'];
        if (cacheHeader) setHubCacheStatus(cacheHeader);

        const firstOperational = list.find((h) => h.isOperational);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        } else if (list.length > 0) {
          setOriginHubId(list[0]._id);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load dispatch hubs.');
        }
      } finally {
        if (active) setLoadingHubs(false);
      }
    }

    fetchHubs();
    return () => {
      active = false;
    };
  }, []);

  const selectedHub = useMemo(
    () => hubs.find((h) => h._id === originHubId) || null,
    [hubs, originHubId]
  );

  const destinationPricing = useMemo(
    () => getDestinationFee(selectedHub?.city, destinationCity),
    [selectedHub, destinationCity]
  );

  const estimatedCharge = useMemo(
    () => calculateEstimatedCharge(weightKg, serviceType, destinationPricing.fee),
    [weightKg, serviceType, destinationPricing.fee]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessInfo(null);
    setSubmitting(true);

    try {
      const res = await apiClient.post('/parcels', {
        originHubId,
        destinationCity: destinationCity.trim(),
        weightKg: Number(weightKg),
        serviceType,
      });

      setSuccessInfo(res.data?.data);
      setDestinationCity('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to book parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>Book a Parcel</h1>
          <p>Select an operational origin hub and get instant pricing before dispatch.</p>
        </div>
        {hubCacheStatus && (
          <span className="cache-pill" title="Hub list response X-Cache header">
            Hubs Cache: <strong>{hubCacheStatus}</strong>
          </span>
        )}
      </div>

      <div className="booking-layout">
        <form onSubmit={handleSubmit} className="panel form-stack">
          <div className="form-group">
            <label htmlFor="originHubId">Origin Hub</label>
            {loadingHubs ? (
              <div className="input-skeleton">Loading dispatch hubs...</div>
            ) : (
              <select
                id="originHubId"
                value={originHubId}
                onChange={(e) => {
                  setOriginHubId(e.target.value);
                  setError('');
                }}
                required
              >
                <option value="" disabled>
                  -- Select Origin Hub --
                </option>
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} — {hub.city} ({hub.pincode}){' '}
                    {hub.isOperational ? '[Operational]' : '[Non-Operational]'}
                  </option>
                ))}
              </select>
            )}
            {selectedHub && !selectedHub.isOperational && (
              <small className="field-warning">
                This hub is currently non-operational. Bookings from it will be rejected.
              </small>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="destinationCity">Destination City</label>
            <input
              id="destinationCity"
              type="text"
              required
              minLength={2}
              maxLength={100}
              placeholder="e.g., Mumbai"
              value={destinationCity}
              onChange={(e) => {
                setDestinationCity(e.target.value);
                setError('');
              }}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="weightKg">Weight (kg)</label>
              <input
                id="weightKg"
                type="number"
                required
                min="0.1"
                max="100"
                step="0.1"
                placeholder="e.g., 2.5"
                value={weightKg}
                onChange={(e) => {
                  setWeightKg(e.target.value);
                  setError('');
                }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="serviceType">Service Type</label>
              <select
                id="serviceType"
                value={serviceType}
                onChange={(e) => {
                  setServiceType(e.target.value);
                  setError('');
                }}
              >
                <option value="standard">Standard (Base Rate)</option>
                <option value="express">Express (1.5x Priority)</option>
              </select>
            </div>
          </div>

          {error && <div className="form-alert form-alert-error">{error}</div>}

          {successInfo && (
            <div className="form-alert form-alert-success">
              <div>
                <strong>Parcel Booked!</strong> Tracking ID:{' '}
                <code>{successInfo.trackingId}</code> · Charged ₹{successInfo.charge}
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => navigate('/parcels')}
              >
                View My Parcels
              </button>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting || loadingHubs || !originHubId}
          >
            {submitting ? 'Confirming Booking...' : 'Confirm & Book Parcel'}
          </button>
        </form>

        <aside className="panel charge-summary">
          <span className="summary-kicker">Live Fare Estimator</span>
          <div className="summary-price">₹{estimatedCharge}</div>
          <p className="summary-caption">Rounded to nearest rupee</p>

          <div className="summary-breakdown">
            <div className="breakdown-row">
              <span>Base Fee</span>
              <strong>₹50</strong>
            </div>
            <div className="breakdown-row">
              <span>Weight Charge ({Number(weightKg) > 0 ? weightKg : 0} kg × ₹20)</span>
              <strong>
                ₹{Number(weightKg) > 0 ? Math.round(20 * Number(weightKg)) : 0}
              </strong>
            </div>
            <div className="breakdown-row">
              <span>Destination ({destinationPricing.label})</span>
              <strong>₹{destinationPricing.fee}</strong>
            </div>
            <div className="breakdown-row">
              <span>Service Multiplier</span>
              <strong>{serviceType === 'express' ? '1.5x (Express)' : '1.0x (Standard)'}</strong>
            </div>
          </div>

          <div className="formula-note">
            Formula:{' '}
            {serviceType === 'express'
              ? '(50 + 20 × weight + dest) × 1.5'
              : '50 + (20 × weight) + dest'}
          </div>
        </aside>
      </div>
    </section>
  );
}

export default BookParcelPage;
