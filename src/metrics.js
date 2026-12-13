
const client = require('prom-client');

const register = new client.Registry();

// Thu thập các chỉ số mặc định của Node.js
client.collectDefaultMetrics({
  register
});

// Theo dõi thời gian xử lý HTTP request
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Thoi gian xu ly HTTP request (giay)',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.05, 0.1, 0.2, 0.3, 0.5, 0.8, 1, 2, 5]
});

register.registerMetric(httpRequestDuration);

// Middleware ghi nhận request
function metricsMiddleware(req, res, next) {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const duration = Number(
      process.hrtime.bigint() - start
    ) / 1e9;

    const route = req.route
      ? req.baseUrl + req.route.path
      : 'unmatched';

    httpRequestDuration.observe(
      {
        method: req.method,
        route,
        status_code: String(res.statusCode)
      },
      duration
    );
  });

  next();
}

module.exports = {
  register,
  metricsMiddleware
};
