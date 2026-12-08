require('dotenv').config();
const mongoose = require('mongoose');
const Hub = require('../models/Hub');

const DEFAULT_HUBS = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Surat Express Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Vadodara North Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: true,
  },
  {
    name: 'Rajkot Maintenance Hub',
    city: 'Rajkot',
    pincode: '360001',
    isOperational: false,
  },
];

/**
 * Ensure initial hubs exist in MongoDB (at least 3 hubs, with at least 1 non-operational).
 */
async function ensureSeedHubs() {
  const existingCount = await Hub.countDocuments();
  if (existingCount > 0) {
    return { seeded: false, count: existingCount };
  }

  const inserted = await Hub.insertMany(DEFAULT_HUBS);
  console.log(`[Seed] Inserted ${inserted.length} initial hubs (1 non-operational).`);
  return { seeded: true, count: inserted.length };
}

if (require.main === module) {
  const connectDB = require('../config/db');
  connectDB()
    .then(() => ensureSeedHubs())
    .then((result) => {
      console.log('[Seed] Completed:', result);
      return mongoose.connection.close();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = {
  DEFAULT_HUBS,
  ensureSeedHubs,
};
