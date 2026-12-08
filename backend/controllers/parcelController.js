const crypto = require('crypto');
const mongoose = require('mongoose');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const parcelEvents = require('../events/parcelEvents');

const ALLOWED_STATUS_TRANSITIONS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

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

  if (!dest || dest === origin) {
    return 0;
  }
  if (NEARBY_CITIES.has(dest)) {
    return 30;
  }
  if (REGIONAL_METROS.has(dest)) {
    return 60;
  }
  if (NATIONAL_METROS.has(dest)) {
    return 90;
  }
  return 75;
}

function calculateCharge(weightKg, serviceType, originCity, destinationCity) {
  const destinationFee = getDestinationFee(originCity, destinationCity);
  const baseCharge = 50 + 20 * weightKg + destinationFee;
  const finalCharge = serviceType === 'express' ? baseCharge * 1.5 : baseCharge;
  return Math.round(finalCharge);
}

async function generateUniqueTrackingId() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const timePart = Date.now().toString(36).toUpperCase().slice(-5);
    const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
    const candidate = `SP${timePart}${randomPart}`;
    const exists = await Parcel.exists({ trackingId: candidate });
    if (!exists) {
      return candidate;
    }
  }
  throw new Error('Failed to generate unique tracking ID');
}

/**
 * POST /api/v1/parcels
 * Authenticated customer or agent books a parcel from an operational hub.
 */
async function createParcel(req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Origin hub not found.',
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: `Hub "${hub.name}" is currently non-operational and cannot accept parcel bookings.`,
      });
    }

    const trackingId = await generateUniqueTrackingId();
    const charge = calculateCharge(weightKg, serviceType, hub.city, destinationCity);

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity,
      weightKg,
      serviceType,
      charge,
      status: 'booked',
    });

    await parcel.populate('originHubId', 'name city pincode isOperational');

    // Emit non-blocking background notification event
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: req.user.email,
    });

    return res.status(201).json({
      success: true,
      message: 'Parcel booked successfully.',
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/parcels/my
 * Returns authenticated user's parcels sorted newest first, with optional status filter.
 */
async function getMyParcels(req, res, next) {
  try {
    const filter = { customerId: req.user.id };
    if (req.query.status && req.query.status !== 'all') {
      const validStatuses = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];
      if (!validStatuses.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status filter value.',
        });
      }
      filter.status = req.query.status;
    }

    const parcels = await Parcel.find(filter)
      .populate('originHubId', 'name city pincode isOperational')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: parcels.length,
      data: parcels,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/parcels
 * Agent-only endpoint to view all parcels in the system.
 */
async function getAllParcels(req, res, next) {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      const validStatuses = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];
      if (!validStatuses.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status filter value.',
        });
      }
      filter.status = req.query.status;
    }

    const parcels = await Parcel.find(filter)
      .populate('originHubId', 'name city pincode isOperational')
      .populate('customerId', 'name email phone role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: parcels.length,
      data: parcels,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/parcels/:id/cancel
 * Customer can cancel only their own parcel and only while status is "booked".
 */
async function cancelParcel(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parcel ID.',
      });
    }

    const parcel = await Parcel.findById(id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only cancel your own parcels.',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(409).json({
        success: false,
        message: `Cannot cancel parcel with status "${parcel.status}". Only "booked" parcels can be cancelled.`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city pincode isOperational');

    return res.status(200).json({
      success: true,
      message: 'Parcel cancelled successfully.',
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/parcels/:id/status
 * Agent-only endpoint enforcing sequential progression:
 * booked -> in-transit -> out-for-delivery -> delivered
 */
async function updateParcelStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status: targetStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parcel ID.',
      });
    }

    const validStatuses = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];
    if (!targetStatus || !validStatuses.includes(targetStatus)) {
      return res.status(400).json({
        success: false,
        message: 'A valid target status is required.',
      });
    }

    const parcel = await Parcel.findById(id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    const expectedNextStatus = ALLOWED_STATUS_TRANSITIONS[parcel.status];
    if (!expectedNextStatus) {
      return res.status(409).json({
        success: false,
        message: `Parcel is currently "${parcel.status}" and cannot be transitioned further.`,
      });
    }

    if (targetStatus !== expectedNextStatus) {
      return res.status(409).json({
        success: false,
        message: `Invalid status transition from "${parcel.status}" to "${targetStatus}". Next allowed status is "${expectedNextStatus}".`,
      });
    }

    parcel.status = expectedNextStatus;
    await parcel.save();
    await parcel.populate('originHubId', 'name city pincode isOperational');
    await parcel.populate('customerId', 'name email phone role');

    return res.status(200).json({
      success: true,
      message: `Parcel status updated to "${expectedNextStatus}".`,
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  updateParcelStatus,
};
