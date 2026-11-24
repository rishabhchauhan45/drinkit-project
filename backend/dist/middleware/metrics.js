"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.metricsMiddleware = exports.activeSocketConnections = exports.ordersPlacedTotal = exports.httpRequestDurationSeconds = exports.register = void 0;
const prom_client_1 = __importDefault(require("prom-client"));
// Create a Registry
exports.register = new prom_client_1.default.Registry();
// Add default recommended metrics (CPU, memory, event loop lag, GC)
prom_client_1.default.collectDefaultMetrics({
    register: exports.register,
    prefix: 'drinkit_'
});
// Custom Metric 1: HTTP Request Duration Histogram
exports.httpRequestDurationSeconds = new prom_client_1.default.Histogram({
    name: 'drinkit_http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]
});
exports.register.registerMetric(exports.httpRequestDurationSeconds);
// Custom Metric 2: Orders Placed Counter
exports.ordersPlacedTotal = new prom_client_1.default.Counter({
    name: 'drinkit_orders_placed_total',
    help: 'Total number of orders placed in DrinkIt',
    labelNames: ['status', 'payment_method']
});
exports.register.registerMetric(exports.ordersPlacedTotal);
// Custom Metric 3: Active WebSocket Connections Gauge
exports.activeSocketConnections = new prom_client_1.default.Gauge({
    name: 'drinkit_active_socket_connections',
    help: 'Number of active live Socket.io connections'
});
exports.register.registerMetric(exports.activeSocketConnections);
/**
 * Express middleware to observe HTTP request latency and throughput
 */
const metricsMiddleware = (req, res, next) => {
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
        exports.httpRequestDurationSeconds.labels(method, route, statusCode).observe(durationInSeconds);
        // Track order placement metric
        if (req.method === 'POST' && req.path === '/api/orders' && res.statusCode >= 200 && res.statusCode < 300) {
            const paymentMethod = req.body?.paymentMethod || 'UNKNOWN';
            exports.ordersPlacedTotal.labels('CONFIRMED', paymentMethod).inc();
        }
    });
    next();
};
exports.metricsMiddleware = metricsMiddleware;
