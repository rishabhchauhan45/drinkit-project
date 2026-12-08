"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.invalidateProductCache = exports.cacheProducts = exports.getProductCacheKey = exports.CACHE_TTL_SECONDS = void 0;
const database_1 = require("../config/database");
exports.CACHE_TTL_SECONDS = 300; // 5 minutes
let redisWriteSupported = true;
/**
 * Builds a deterministic Redis key based on request URL and query parameters.
 */
const getProductCacheKey = (req) => {
    if (req.params.id) {
        return `products:detail:${req.params.id}`;
    }
    const category = req.query.category || 'all';
    const page = req.query.page || '1';
    const limit = req.query.limit || '12';
    const sort = req.query.sort || 'default';
    const search = req.query.search || '';
    return `products:list:${category.toLowerCase()}:${page}:${limit}:${sort}:${search}`;
};
exports.getProductCacheKey = getProductCacheKey;
/**
 * Express middleware to cache product API responses in Redis.
 * Sets 'X-Cache: HIT' on cache hit, or 'X-Cache: MISS' on cache miss.
 */
const cacheProducts = (ttlSeconds = exports.CACHE_TTL_SECONDS) => {
    return async (req, res, next) => {
        if (req.method !== 'GET') {
            return next();
        }
        const key = (0, exports.getProductCacheKey)(req);
        try {
            const cachedData = await database_1.redis.get(key);
            if (cachedData) {
                res.setHeader('X-Cache', 'HIT');
                res.setHeader('X-Cache-Key', key);
                const parsed = JSON.parse(cachedData);
                return res.json(parsed);
            }
        }
        catch (err) {
            console.warn('[Redis Cache] Failed to read from cache:', err);
        }
        res.setHeader('X-Cache', 'MISS');
        res.setHeader('X-Cache-Key', key);
        // Intercept res.json to populate the Redis cache on successful responses
        const originalJson = res.json.bind(res);
        res.json = (body) => {
            if (redisWriteSupported && res.statusCode >= 200 && res.statusCode < 300 && body?.success) {
                database_1.redis.setex(key, ttlSeconds, JSON.stringify(body)).catch((err) => {
                    const msg = err?.message || String(err);
                    if (msg.includes('NOPERM') || msg.includes('READONLY')) {
                        if (redisWriteSupported) {
                            redisWriteSupported = false;
                            console.warn('ℹ️ [Redis Cache] Redis user lacks write permission; bypassing cache writes cleanly.');
                        }
                    }
                    else {
                        console.warn('[Redis Cache] Failed to write cache entry:', msg);
                    }
                });
            }
            return originalJson(body);
        };
        next();
    };
};
exports.cacheProducts = cacheProducts;
/**
 * Automatically invalidates all matching products:* keys in Redis.
 * Called whenever an Admin creates, updates, or deletes a product, or updates inventory.
 */
const invalidateProductCache = async () => {
    try {
        const stream = database_1.redis.scanStream({
            match: 'products:*',
            count: 100
        });
        const keysToDelete = [];
        stream.on('data', (resultKeys) => {
            for (const k of resultKeys) {
                keysToDelete.push(k);
            }
        });
        await new Promise((resolve) => {
            stream.on('end', async () => {
                if (keysToDelete.length > 0) {
                    await database_1.redis.del(...keysToDelete);
                    console.log(`🧹 [Cache Invalidation] Successfully cleared ${keysToDelete.length} 'products:*' cache entries.`);
                }
                resolve();
            });
            stream.on('error', (err) => {
                console.warn('[Cache Invalidation] Scan error:', err);
                resolve();
            });
        });
    }
    catch (err) {
        console.warn('[Cache Invalidation] Unexpected error:', err);
    }
};
exports.invalidateProductCache = invalidateProductCache;
