"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = exports.redis = exports.rlsPrisma = exports.prisma = void 0;
const client_1 = require("@prisma/client");
const mongoose_1 = __importDefault(require("mongoose"));
const ioredis_1 = __importDefault(require("ioredis"));
const rlsContext_1 = require("../db/rlsContext");
exports.prisma = new client_1.PrismaClient({
    log: ['warn'],
});
// Dedicated RLS-aware Prisma client using DATABASE_RLS_URL (non-superuser role drinkit_app_user)
// when configured, falling back to DATABASE_URL in local/dev environments.
const rlsDatabaseUrl = (0, rlsContext_1.getRlsDatabaseUrl)();
exports.rlsPrisma = rlsDatabaseUrl
    ? new client_1.PrismaClient({
        datasources: { db: { url: rlsDatabaseUrl } },
        log: ['warn'],
    })
    : exports.prisma;
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const isTls = redisUrl.startsWith('rediss://') || redisUrl.includes('upstash.io');
exports.redis = new ioredis_1.default(redisUrl, {
    maxRetriesPerRequest: 1,
    enableReadyCheck: false,
    lazyConnect: true,
    ...(isTls ? { tls: { rejectUnauthorized: false } } : {}),
    retryStrategy: (times) => {
        // Stop retrying quickly to allow in-memory fallback
        if (times > 2)
            return null;
        return Math.min(times * 100, 1000);
    }
});
exports.redis.on('error', (err) => {
    console.warn('⚠️ Redis connection issue (cache/rate limiting degraded):', err.message);
});
const connectDB = async () => {
    // 1. PostgreSQL (Prisma)
    try {
        await exports.prisma.$connect();
        console.log('✅ PostgreSQL connected');
    }
    catch (error) {
        console.warn('⚠️ PostgreSQL connection pending or cold-starting (Neon compute resuming):', error.message || error);
    }
    // 2. MongoDB Atlas / Local
    try {
        if (process.env.MONGODB_URI) {
            await mongoose_1.default.connect(process.env.MONGODB_URI, {
                serverSelectionTimeoutMS: 5000,
            });
            console.log('✅ MongoDB connected');
        }
        else {
            console.warn('⚠️ MONGODB_URI not provided in .env');
        }
    }
    catch (mongoError) {
        console.warn('⚠️ MongoDB connection failed (check your MONGODB_URI in .env):', mongoError.message);
    }
    // 3. Upstash / Local Redis
    try {
        await exports.redis.ping();
        console.log('✅ Redis connected');
    }
    catch (redisError) {
        console.warn('⚠️ Redis ping failed, fallback to in-memory/bypass mode:', redisError.message);
    }
};
exports.connectDB = connectDB;
