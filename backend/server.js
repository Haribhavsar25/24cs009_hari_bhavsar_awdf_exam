require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { ensureSeedHubs } = require('./seed/seedHubs');
const { registerNotificationListeners } = require('./listeners/notificationListener');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    registerNotificationListeners();
    await connectDB();
    await ensureSeedHubs();

    app.listen(PORT, () => {
      console.log(`[SwiftParcel] Backend server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[SwiftParcel] Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
