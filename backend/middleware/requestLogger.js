/**
 * Global HTTP request logger recording method, path, status code, and latency.
 */
function requestLogger(req, res, next) {
  const startNs = process.hrtime.bigint();
  const timestamp = new Date().toISOString();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    console.log(
      `[HTTP] [${timestamp}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs.toFixed(2)} ms)`
    );
  });

  next();
}

module.exports = requestLogger;
