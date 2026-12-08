const mongoose = require('mongoose');
const Hub = require('../models/Hub');
const { hubCache, HUBS_CACHE_KEY } = require('../config/cache');

/**
 * GET /api/v1/hubs
 * Returns all hubs with 60s node-cache caching and X-Cache HIT/MISS headers.
 */
async function getHubs(_req, res, next) {
  try {
    const cachedHubs = hubCache.get(HUBS_CACHE_KEY);
    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cachedHubs.length,
        data: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    hubCache.set(HUBS_CACHE_KEY, hubs);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      count: hubs.length,
      data: hubs,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/hubs/:id
 * Agent-only endpoint to update hub details/operational status and invalidate hub cache.
 */
async function updateHub(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid hub ID.',
      });
    }

    const updates = {};
    if (req.body.isOperational !== undefined) {
      if (typeof req.body.isOperational !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'isOperational must be a boolean value.',
        });
      }
      updates.isOperational = req.body.isOperational;
    }

    if (req.body.name !== undefined) updates.name = String(req.body.name).trim();
    if (req.body.city !== undefined) updates.city = String(req.body.city).trim();
    if (req.body.pincode !== undefined) updates.pincode = String(req.body.pincode).trim();

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one valid field to update (e.g. isOperational).',
      });
    }

    const updatedHub = await Hub.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updatedHub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.',
      });
    }

    // Invalidate cached hub list so subsequent GET /api/v1/hubs sees fresh data
    hubCache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Hub updated successfully and cache invalidated.',
      data: updatedHub,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getHubs,
  updateHub,
};
