import { Request, Response, NextFunction } from 'express';
import client from 'prom-client';

// Create a Registry
export const register = new client.Registry();

// Add default recommended metrics (CPU, memory, event loop lag, GC)
client.collectDefaultMetrics({
  register,
  prefix: 'drinkit_'
});

// Custom Metric 1: HTTP Request Duration Histogram
export const httpRequestDurationSeconds = new client.Histogram({
  name: 'drinkit_http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]
});
register.registerMetric(httpRequestDurationSeconds);

// Custom Metric 2: Orders Placed Counter
export const ordersPlacedTotal = new client.Counter({
  name: 'drinkit_orders_placed_total',
  help: 'Total number of orders placed in DrinkIt',
  labelNames: ['status', 'payment_method']
});
register.registerMetric(ordersPlacedTotal);

// Custom Metric 3: Active WebSocket Connections Gauge
export const activeSocketConnections = new client.Gauge({
  name: 'drinkit_active_socket_connections',
  help: 'Number of active live Socket.io connections'
});
register.registerMetric(activeSocketConnections);

/**
 * Express middleware to observe HTTP request latency and throughput
 */
export const metricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // Ignore Prometheus scraper endpoint itself to avoid polluting latency metrics
  if (req.path === '/metrics') {
    return next();
  }

  const start = process.hrtime();

  res.on('finish', () => {
    const diff = process.hrtime(start);
    const durationInSeconds = diff[0] + diff[1] / 1e9;
    
    // Normalize path to prevent high-cardinality route labels
    const route = req.baseUrl || req.path || 'unknown';
    const method = req.method;
    const statusCode = res.statusCode.toString();

    httpRequestDurationSeconds.labels(method, route, statusCode).observe(durationInSeconds);

    // Track order placement metric
    if (req.method === 'POST' && req.path === '/api/orders' && res.statusCode >= 200 && res.statusCode < 300) {
      const paymentMethod = req.body?.paymentMethod || 'UNKNOWN';
      ordersPlacedTotal.labels('CONFIRMED', paymentMethod).inc();
    }
  });

  next();
};

