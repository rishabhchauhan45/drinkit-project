import { Request, Response, NextFunction } from 'express';
import { redis } from '../config/database';

export const CACHE_TTL_SECONDS = 300; // 5 minutes
let redisWriteSupported = true;

/**
 * Builds a deterministic Redis key based on request URL and query parameters.
 */
export const getProductCacheKey = (req: Request): string => {
  if (req.params.id) {
    return `products:detail:${req.params.id}`;
  }
  const category = (req.query.category as string) || 'all';
  const page = (req.query.page as string) || '1';
  const limit = (req.query.limit as string) || '12';
  const sort = (req.query.sort as string) || 'default';
  const search = (req.query.search as string) || '';
  return `products:list:${category.toLowerCase()}:${page}:${limit}:${sort}:${search}`;
};

/**
 * Express middleware to cache product API responses in Redis.
 * Sets 'X-Cache: HIT' on cache hit, or 'X-Cache: MISS' on cache miss.
 */
export const cacheProducts = (ttlSeconds: number = CACHE_TTL_SECONDS) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET') {
      return next();
    }

    const key = getProductCacheKey(req);

    try {
      const cachedData = await redis.get(key);
      if (cachedData) {
        res.setHeader('X-Cache', 'HIT');
        res.setHeader('X-Cache-Key', key);
        const parsed = JSON.parse(cachedData);
        return res.json(parsed);
      }
    } catch (err) {
      console.warn('[Redis Cache] Failed to read from cache:', err);
    }

    res.setHeader('X-Cache', 'MISS');
    res.setHeader('X-Cache-Key', key);

    // Intercept res.json to populate the Redis cache on successful responses
    const originalJson = res.json.bind(res);
    res.json = (body: any) => {
      if (redisWriteSupported && res.statusCode >= 200 && res.statusCode < 300 && body?.success) {
        redis.setex(key, ttlSeconds, JSON.stringify(body)).catch((err: any) => {
          const msg = err?.message || String(err);
          if (msg.includes('NOPERM') || msg.includes('READONLY')) {
            if (redisWriteSupported) {
              redisWriteSupported = false;
              console.warn('ℹ️ [Redis Cache] Redis user lacks write permission; bypassing cache writes cleanly.');
            }
          } else {
            console.warn('[Redis Cache] Failed to write cache entry:', msg);
          }
        });
      }
      return originalJson(body);
    };

    next();
  };
};

/**
 * Automatically invalidates all matching products:* keys in Redis.
 * Called whenever an Admin creates, updates, or deletes a product, or updates inventory.
 */
export const invalidateProductCache = async () => {
  try {
    const stream = redis.scanStream({
      match: 'products:*',
      count: 100
    });

    const keysToDelete: string[] = [];
    stream.on('data', (resultKeys: string[]) => {
      for (const k of resultKeys) {
        keysToDelete.push(k);
      }
    });

    await new Promise<void>((resolve) => {
      stream.on('end', async () => {
        if (keysToDelete.length > 0) {
          await redis.del(...keysToDelete);
          console.log(`🧹 [Cache Invalidation] Successfully cleared ${keysToDelete.length} 'products:*' cache entries.`);
        }
        resolve();
      });
      stream.on('error', (err: any) => {
        console.warn('[Cache Invalidation] Scan error:', err);
        resolve();
      });
    });
  } catch (err) {
    console.warn('[Cache Invalidation] Unexpected error:', err);
  }
};
