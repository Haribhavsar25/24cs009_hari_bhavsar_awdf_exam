const NodeCache = require('node-cache');

/**
 * Shared in-memory cache for hub lookups.
 * TTL is 60 seconds per ITUE301 SET A specification.
 */
const hubCache = new NodeCache({
  stdTTL: 60,
  checkperiod: 15,
  useClones: true,
});

const HUBS_CACHE_KEY = 'all_hubs';

module.exports = {
  hubCache,
  HUBS_CACHE_KEY,
};
