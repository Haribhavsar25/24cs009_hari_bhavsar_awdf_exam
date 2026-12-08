require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { ensureSeedHubs } = require('./seed/seedHubs');
const { registerNotificationListeners } = require('./listeners/notificationListener');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  registerNotificationListeners();

  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await connectDB();
      await ensureSeedHubs();

      app.listen(PORT, () => {
        console.log(`[SwiftParcel] Backend server running on http://localhost:${PORT}`);
      });
      return;
    } catch (err) {
      console.error(
        `[SwiftParcel] Startup attempt ${attempt}/${maxAttempts} failed:`,
        err.message
      );
      if (attempt === maxAttempts) {
        process.exit(1);
      }
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }
}

startServer();
