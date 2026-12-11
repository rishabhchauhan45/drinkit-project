"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.corsOptions = exports.config = void 0;
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const compression_1 = __importDefault(require("compression"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const path_1 = __importDefault(require("path"));
const http_1 = require("http");
const mongoose_1 = __importDefault(require("mongoose"));
const database_1 = require("./config/database");
const socket_1 = require("./controllers/socket");
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const productRoutes_1 = __importDefault(require("./routes/productRoutes"));
const orderRoutes_1 = __importDefault(require("./routes/orderRoutes"));
const adminRoutes_1 = __importDefault(require("./routes/adminRoutes"));
const deliveryRoutes_1 = __importDefault(require("./routes/deliveryRoutes"));
const couponRoutes_1 = __importDefault(require("./routes/couponRoutes"));
const aiRoutes_1 = __importDefault(require("./routes/aiRoutes"));
const paymentRoutes_1 = __importDefault(require("./routes/paymentRoutes"));
const webhookRoutes_1 = __importDefault(require("./routes/webhookRoutes"));
const paymentController_1 = require("./controllers/paymentController");
const productController_1 = require("./controllers/productController");
const errorHandler_1 = require("./middleware/errorHandler");
const kafka_1 = require("./config/kafka");
const kafkaConsumer_1 = require("./services/kafkaConsumer");
const notificationConsumer_1 = require("./services/notificationConsumer");
const inventoryWorker_1 = require("./services/inventoryWorker");
const metrics_1 = require("./middleware/metrics");
const rateLimiter_1 = require("./middleware/rateLimiter");
exports.config = {
    port: process.env.PORT || 5000,
    nodeEnv: process.env.NODE_ENV || 'development'
};
const app = (0, express_1.default)();
const server = (0, http_1.createServer)(app);
const PORT = process.env.PORT || 5000;
// Security headers tailored for e-commerce with Razorpay and WebSockets
app.use((0, helmet_1.default)({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: false,
    contentSecurityPolicy: false,
}));
// Robust dynamic CORS configuration
exports.corsOptions = {
    origin: (origin, callback) => {
        // Requests with no origin (curl, mobile, server-to-server) are allowed
        if (!origin)
            return callback(null, true);
        if ((0, socket_1.isOriginAllowed)(origin)) {
            return callback(null, true);
        }
        // Dynamic fallback allows all valid origins while respecting credentials
        return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD'],
    allowedHeaders: [
        'Origin',
        'X-Requested-With',
        'Content-Type',
        'Accept',
        'Authorization',
        'X-Cache',
        'Range',
        'baggage',
        'sentry-trace'
    ],
    exposedHeaders: ['X-Cache', 'Content-Range', 'X-Total-Count', 'Authorization'],
    optionsSuccessStatus: 200,
    maxAge: 86400,
};
app.use((0, cors_1.default)(exports.corsOptions));
app.options('*', (0, cors_1.default)(exports.corsOptions));
app.use((0, compression_1.default)());
app.use((0, morgan_1.default)('dev'));
// Static files for invoices and public assets
app.use('/public', express_1.default.static(path_1.default.join(process.cwd(), 'public')));
// Metrics collection middleware (Prometheus)
app.use(metrics_1.metricsMiddleware);
// Prometheus scraper endpoint
app.get('/metrics', async (req, res) => {
    try {
        res.setHeader('Content-Type', metrics_1.register.contentType);
        res.send(await metrics_1.register.metrics());
    }
    catch (err) {
        res.status(500).send(err);
    }
});
// Comprehensive Production Healthcheck for Cloud Platforms & Render/Railway Probes
app.get('/api/health', async (req, res) => {
    let postgresStatus = 'healthy';
    let mongoStatus = 'healthy';
    let redisStatus = 'healthy';
    const kafkaStatus = process.env.ENABLE_KAFKA === 'true' ? 'healthy' : 'disabled (direct socket.io mode)';
    try {
        await database_1.prisma.$queryRaw `SELECT 1`;
    }
    catch (e) {
        postgresStatus = `unhealthy: ${e?.message || e}`;
    }
    try {
        if (mongoose_1.default.connection.readyState !== 1) {
            mongoStatus = 'disconnected';
        }
    }
    catch (e) {
        mongoStatus = `unhealthy: ${e?.message || e}`;
    }
    try {
        await database_1.redis.ping();
    }
    catch (e) {
        redisStatus = `unhealthy: ${e?.message || e}`;
    }
    const isHealthy = postgresStatus === 'healthy';
    res.status(isHealthy ? 200 : 503).json({
        status: isHealthy ? 'ok' : 'degraded',
        uptime: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
        services: {
            postgres: postgresStatus,
            mongodb: mongoStatus,
            redis: redisStatus,
            kafka: kafkaStatus
        }
    });
});
// Webhook must be parsed as raw body for signature verification
app.post('/api/payments/webhook', express_1.default.raw({ type: 'application/json' }), paymentController_1.paymentController.webhookHandler);
app.use(express_1.default.json({
    limit: '50mb',
    verify: (req, _res, buf) => {
        req.rawBody = buf.toString();
    }
}));
app.use(express_1.default.urlencoded({ extended: true, limit: '50mb' }));
app.use((0, cookie_parser_1.default)());
// Apply distributed Redis rate limiting to all /api routes
app.use('/api', rateLimiter_1.generalApiLimiter);
// AI Sommelier Pairings for Cart
app.post('/api/cart/pairings', productController_1.productController.getCartPairings);
app.use('/api/auth', authRoutes_1.default);
app.use('/api/admin', adminRoutes_1.default);
app.use('/api/products', productRoutes_1.default);
app.use('/api/orders', orderRoutes_1.default);
app.use('/api/payments', paymentRoutes_1.default);
app.use('/api/ai', aiRoutes_1.default);
app.use('/api/delivery', deliveryRoutes_1.default);
app.use('/api/coupons', couponRoutes_1.default);
app.use('/api/track', require('./routes/trackRoutes').default);
app.use('/api/webhooks', webhookRoutes_1.default);
// 404 handler for unknown API routes
app.use((req, res, next) => {
    res.status(404).json({
        success: false,
        message: 'API endpoint not found',
        errors: []
    });
});
app.use(errorHandler_1.errorHandler);
(0, database_1.connectDB)().then(async () => {
    (0, socket_1.initSocket)(server);
    // Start background inventory expiration cleanup worker (10-min reservation cleanup)
    (0, inventoryWorker_1.startInventoryWorker)();
    // Initialize Kafka consumers only when ENABLE_KAFKA=true
    if (process.env.ENABLE_KAFKA === 'true') {
        await (0, kafka_1.connectKafka)();
        await (0, kafkaConsumer_1.startDeliveryLocationConsumer)();
        await (0, notificationConsumer_1.startNotificationConsumer)();
    }
    else {
        console.log('ℹ️ Kafka disabled via env - using direct Socket.io mode');
    }
    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.error(`❌ Port ${PORT} is already in use by another process.`);
            console.error(`💡 Tip: Run 'Stop-Process -Id (Get-NetTCPConnection -LocalPort ${PORT} -ErrorAction SilentlyContinue).OwningProcess -Force' in PowerShell.`);
            process.exit(1);
        }
        else {
            console.error('Server error:', err);
        }
    });
    server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
});
const handleGracefulShutdown = () => {
    server.close(() => {
        process.exit(0);
    });
};
process.on('SIGINT', handleGracefulShutdown);
process.on('SIGTERM', handleGracefulShutdown);
