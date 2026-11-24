import rateLimit from 'express-rate-limit';
import { redis } from '../config/database';

/**
 * Universal Redis Store for express-rate-limit
 * Uses standard atomic INCR + EXPIRE commands without Lua SCRIPT LOAD,
 * guaranteeing 100% compatibility with Upstash Redis, AWS ElastiCache, and local Redis.
 */
class UniversalRedisStore {
  prefix: string;
  windowMs: number;

  constructor(prefix: string, windowMs: number) {
    this.prefix = prefix;
    this.windowMs = windowMs;
  }

  async increment(key: string): Promise<{ totalHits: number; resetTime: Date }> {
    const redisKey = `${this.prefix}${key}`;
    const ttlSeconds = Math.ceil(this.windowMs / 1000);

    try {
      const hits = await redis.incr(redisKey);
      if (hits === 1) {
        await redis.expire(redisKey, ttlSeconds);
      }
      const pttl = await redis.pttl(redisKey);
      const resetTime = new Date(Date.now() + (pttl > 0 ? pttl : this.windowMs));
      return { totalHits: hits, resetTime };
    } catch (err: any) {
      // Non-blocking graceful fallback if Redis hiccup occurs
      return { totalHits: 1, resetTime: new Date(Date.now() + this.windowMs) };
    }
  }

  async decrement(key: string): Promise<void> {
    try {
      await redis.decr(`${this.prefix}${key}`);
    } catch {}
  }

  async resetKey(key: string): Promise<void> {
    try {
      await redis.del(`${this.prefix}${key}`);
    } catch {}
  }
}

/**
 * General API Rate Limiter
 * 100 requests per 1 minute per IP
 */
export const generalApiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  standardHeaders: true, // Return standard RateLimit-* headers
  legacyHeaders: false,
  store: new UniversalRedisStore('rl:gen:', 60 * 1000),
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: 'Too many requests. Please slow down and try again in 1 minute.',
      retryAfterSeconds: 60
    });
  }
});

/**
 * Strict Authentication Rate Limiter
 * 10 attempts per 15 minutes per IP for /login & /register
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: new UniversalRedisStore('rl:auth:', 15 * 60 * 1000),
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: 'Too many authentication attempts. Please try again in 15 minutes.',
      retryAfterSeconds: 900
    });
  }
});
