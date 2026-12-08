const parcelEvents = require('../events/parcelEvents');

/**
 * Simulate sending a booking notification asynchronously (2 seconds)
 * without blocking the HTTP response cycle.
 */
async function handleParcelBooked({ trackingId, destinationCity, email }) {
  const startedAt = new Date().toISOString();
  console.log(
    `[Notification] [${startedAt}] START sending booking confirmation to ${email} for parcel ${trackingId} (Destination: ${destinationCity})`
  );

  try {
    if (!trackingId || !destinationCity || !email) {
      throw new Error('Missing required notification payload fields');
    }

    // Simulate external email/SMS dispatch latency (2 seconds)
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const completedAt = new Date().toISOString();
    console.log(
      `[Notification] [${completedAt}] COMPLETED booking confirmation for ${trackingId} -> ${email}`
    );
  } catch (err) {
    const failedAt = new Date().toISOString();
    console.error(
      `[Notification] [${failedAt}] ERROR processing notification for ${trackingId || 'UNKNOWN'}:`,
      err.message
    );
  }
}

function registerNotificationListeners() {
  parcelEvents.on('parcel-booked', (payload) => {
    // Schedule on next tick / microtask and swallow rejections inside handler
    setImmediate(() => {
      handleParcelBooked(payload).catch((err) => {
        console.error('[Notification] Unexpected listener failure:', err.message);
      });
    });
  });

  parcelEvents.on('error', (err) => {
    console.error('[ParcelEvents] Emitter error:', err.message);
  });
}

module.exports = {
  registerNotificationListeners,
  handleParcelBooked,
};
