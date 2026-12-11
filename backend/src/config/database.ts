import { PrismaClient } from '@prisma/client';
import mongoose from 'mongoose';
import Redis from 'ioredis';
import { getRlsDatabaseUrl } from '../db/rlsContext';

export const prisma = new PrismaClient({
  log: ['warn'],
});

// Dedicated RLS-aware Prisma client using DATABASE_RLS_URL (non-superuser role drinkit_app_user)
// when configured, falling back to DATABASE_URL in local/dev environments.
const rlsDatabaseUrl = getRlsDatabaseUrl();
export const rlsPrisma = rlsDatabaseUrl
  ? new PrismaClient({
      datasources: { db: { url: rlsDatabaseUrl } },
      log: ['warn'],
    })
  : prisma;

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const isTls = redisUrl.startsWith('rediss://') || redisUrl.includes('upstash.io');

export const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: 1,
  enableReadyCheck: false,
  lazyConnect: true,
  ...(isTls ? { tls: { rejectUnauthorized: false } } : {}),
  retryStrategy: (times) => {
    // Stop retrying quickly to allow in-memory fallback
    if (times > 2) return null;
    return Math.min(times * 100, 1000);
  }
});

redis.on('error', (err) => {
  console.warn('⚠️ Redis connection issue (cache/rate limiting degraded):', err.message);
});

export const connectDB = async () => {
  // 1. PostgreSQL (Prisma)
  try {
    await prisma.$connect();
    console.log('✅ PostgreSQL connected');
  } catch (error: any) {
    console.warn('⚠️ PostgreSQL connection pending or cold-starting (Neon compute resuming):', error.message || error);
  }

  // 2. MongoDB Atlas / Local
  try {
    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log('✅ MongoDB connected');
    } else {
      console.warn('⚠️ MONGODB_URI not provided in .env');
    }
  } catch (mongoError: any) {
    console.warn('⚠️ MongoDB connection failed (check your MONGODB_URI in .env):', mongoError.message);
  }

  // 3. Upstash / Local Redis
  try {
    await redis.ping();
    console.log('✅ Redis connected');
  } catch (redisError: any) {
    console.warn('⚠️ Redis ping failed, fallback to in-memory/bypass mode:', redisError.message);
  }
};
