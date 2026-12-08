const dns = require('dns');
const tls = require('tls');
const mongoose = require('mongoose');

/**
 * Connect to MongoDB Atlas (SwiftParcelDB) using process.env.MONGO_URI.
 * Retries transient TLS/network handshakes up to 3 times.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri || uri === 'MY_MONGODB_ATLAS_CONNECTION_STRING') {
    throw new Error(
      'MONGO_URI is not configured in backend/.env. Please set your MongoDB Atlas connection string.'
    );
  }

  if (uri.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    // Avoid Node 24 OpenSSL 3.5 TLS 1.3 alert 80 issues with MongoDB Atlas shards
    tls.DEFAULT_MAX_VERSION = 'TLSv1.2';
  }

  mongoose.set('strictQuery', true);

  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const conn = await mongoose.connect(uri, {
        dbName: 'SwiftParcelDB',
        family: 4,
        serverSelectionTimeoutMS: 10000,
      });
      console.log('MongoDB Connected Successfully');
      console.log(`[MongoDB] Host: ${conn.connection.host} | Database: ${conn.connection.name}`);
      return conn;
    } catch (err) {
      console.error(`[MongoDB] Connection attempt ${attempt}/${maxAttempts} failed:`, err.message);
      if (attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }
}

module.exports = connectDB;
