import React from 'react';

const STATUS_LABELS = {
  booked: 'Booked',
  'in-transit': 'In-transit',
  'out-for-delivery': 'Out-for-delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function ParcelCard({ parcel, onCancel, cancellingId }) {
  const isExpress = parcel.serviceType === 'express';
  const isBooked = parcel.status === 'booked';
  const hubName = parcel.originHubId?.name || 'Origin Hub';
  const hubCity = parcel.originHubId?.city;

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="parcel-label">Tracking ID</span>
          <h3 className="parcel-tracking">{parcel.trackingId}</h3>
        </div>
        <div className="parcel-badges">
          {isExpress && <span className="badge badge-express">EXPRESS</span>}
          <span className={`badge badge-status status-${parcel.status}`}>
            {STATUS_LABELS[parcel.status] || parcel.status}
          </span>
        </div>
      </div>

      <div className="parcel-grid">
        <div className="parcel-field">
          <span className="parcel-label">Destination City</span>
          <span className="parcel-value">{parcel.destinationCity}</span>
        </div>
        <div className="parcel-field">
          <span className="parcel-label">Weight</span>
          <span className="parcel-value">{parcel.weightKg} kg</span>
        </div>
        <div className="parcel-field">
          <span className="parcel-label">Service Type</span>
          <span className="parcel-value capitalize">{parcel.serviceType}</span>
        </div>
        <div className="parcel-field">
          <span className="parcel-label">Charge</span>
          <span className="parcel-value parcel-charge">₹{parcel.charge}</span>
        </div>
      </div>

      <div className="parcel-card-footer">
        <span className="parcel-origin">
          From: {hubName}
          {hubCity ? ` (${hubCity})` : ''}
        </span>

        {isBooked && typeof onCancel === 'function' && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={cancellingId === parcel._id}
            onClick={() => onCancel(parcel._id)}
          >
            {cancellingId === parcel._id ? 'Cancelling...' : 'Cancel'}
          </button>
        )}
      </div>
    </article>
  );
}

export default ParcelCard;
