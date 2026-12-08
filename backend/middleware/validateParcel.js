const mongoose = require('mongoose');

/**
 * Validate incoming parcel booking payload before hitting the controller.
 */
function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;
  const errors = [];

  if (!originHubId || !mongoose.Types.ObjectId.isValid(originHubId)) {
    errors.push('A valid originHubId is required.');
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length < 2) {
    errors.push('destinationCity must be at least 2 characters long.');
  } else if (destinationCity.trim().length > 100) {
    errors.push('destinationCity cannot exceed 100 characters.');
  }

  const parsedWeight = Number(weightKg);
  if (weightKg === undefined || weightKg === null || Number.isNaN(parsedWeight) || !Number.isFinite(parsedWeight)) {
    errors.push('weightKg must be a valid number.');
  } else if (parsedWeight < 0.1 || parsedWeight > 100) {
    errors.push('weightKg must be between 0.1 and 100 kg.');
  }

  if (!['standard', 'express'].includes(serviceType)) {
    errors.push('serviceType must be either "standard" or "express".');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors,
    });
  }

  req.body.destinationCity = destinationCity.trim();
  req.body.weightKg = parsedWeight;

  return next();
}

module.exports = validateParcel;
