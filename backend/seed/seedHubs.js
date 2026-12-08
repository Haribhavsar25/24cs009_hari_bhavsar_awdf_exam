require('dotenv').config();
const mongoose = require('mongoose');
const Hub = require('../models/Hub');

const DEFAULT_HUBS = [
  {
    name: 'Ahmedabad Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Surat Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Vadodara Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: false,
  },
];

/**
 * Idempotently ensure the 3 required hubs exist in SwiftParcelDB without creating duplicates.
 */
async function ensureSeedHubs() {
  let insertedCount = 0;

  for (const hub of DEFAULT_HUBS) {
    const result = await Hub.updateOne(
      { name: hub.name },
      { $setOnInsert: hub },
      { upsert: true }
    );
    if (result.upsertedCount > 0) {
      insertedCount += 1;
    }
  }

  const totalCount = await Hub.countDocuments();
  if (insertedCount > 0) {
    console.log(`[Seed] Inserted ${insertedCount} hub(s). Total hubs in DB: ${totalCount}.`);
  }
  return { insertedCount, totalCount };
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
      console.error('[Seed] Failed:', err.message);
      process.exit(1);
    });
}

module.exports = {
  DEFAULT_HUBS,
  ensureSeedHubs,
};
