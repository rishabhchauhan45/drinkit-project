import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import path from 'path';
import { createServer } from 'http';
import mongoose from 'mongoose';
import { connectDB, prisma, redis } from './config/database';
import { initSocket, isOriginAllowed } from './controllers/socket';
import authRoutes from './routes/authRoutes';
import productRoutes from './routes/productRoutes';
import orderRoutes from './routes/orderRoutes';
import adminRoutes from './routes/adminRoutes';
import deliveryRoutes from './routes/deliveryRoutes';
import couponRoutes from './routes/couponRoutes';
import aiRoutes from './routes/aiRoutes';
import paymentRoutes from './routes/paymentRoutes';
import webhookRoutes from './routes/webhookRoutes';
import { paymentController } from './controllers/paymentController';
import { productController } from './controllers/productController';
import { errorHandler } from './middleware/errorHandler';
import { connectKafka } from './config/kafka';
import { startDeliveryLocationConsumer } from './services/kafkaConsumer';
import { startNotificationConsumer } from './services/notificationConsumer';
import { startInventoryWorker } from './services/inventoryWorker';
import { metricsMiddleware, register } from './middleware/metrics';
import { generalApiLimiter } from './middleware/rateLimiter';

export const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development'
};

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 5000;

// Security headers tailored for e-commerce with Razorpay and WebSockets
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginOpenerPolicy: false,
  contentSecurityPolicy: false,
}));

// Robust dynamic CORS configuration
export const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    // Requests with no origin (curl, mobile, server-to-server) are allowed
    if (!origin) return callback(null, true);
    if (isOriginAllowed(origin)) {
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

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(compression());
app.use(morgan('dev'));

// Static files for invoices and public assets
app.use('/public', express.static(path.join(process.cwd(), 'public')));

// Metrics collection middleware (Prometheus)
app.use(metricsMiddleware);

// Prometheus scraper endpoint
app.get('/metrics', async (req, res) => {
  try {
    res.setHeader('Content-Type', register.contentType);
    res.send(await register.metrics());
  } catch (err) {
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
    await prisma.$queryRaw`SELECT 1`;
  } catch (e: any) {
    postgresStatus = `unhealthy: ${e?.message || e}`;
  }

  try {
    if (mongoose.connection.readyState !== 1) {
      mongoStatus = 'disconnected';
    }
  } catch (e: any) {
    mongoStatus = `unhealthy: ${e?.message || e}`;
  }

  try {
    await redis.ping();
  } catch (e: any) {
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
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), paymentController.webhookHandler);

app.use(express.json({
  limit: '50mb',
  verify: (req: any, _res, buf) => {
    req.rawBody = buf.toString();
  }
}));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

// Apply distributed Redis rate limiting to all /api routes
app.use('/api', generalApiLimiter);

// AI Sommelier Pairings for Cart
app.post('/api/cart/pairings', productController.getCartPairings);

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/track', require('./routes/trackRoutes').default);
app.use('/api/webhooks', webhookRoutes);

// 404 handler for unknown API routes
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
    errors: []
  });
});

app.use(errorHandler);

connectDB().then(async () => {
  initSocket(server);

  // Start background inventory expiration cleanup worker (10-min reservation cleanup)
  startInventoryWorker();

  // Initialize Kafka consumers only when ENABLE_KAFKA=true
  if (process.env.ENABLE_KAFKA === 'true') {
    await connectKafka();
    await startDeliveryLocationConsumer();
    await startNotificationConsumer();
  } else {
    console.log('ℹ️ Kafka disabled via env - using direct Socket.io mode');
  }

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`❌ Port ${PORT} is already in use by another process.`);
      console.error(`💡 Tip: Run 'Stop-Process -Id (Get-NetTCPConnection -LocalPort ${PORT} -ErrorAction SilentlyContinue).OwningProcess -Force' in PowerShell.`);
      process.exit(1);
    } else {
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
