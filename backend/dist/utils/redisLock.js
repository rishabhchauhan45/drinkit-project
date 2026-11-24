"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.releaseMultipleLocks = exports.acquireMultipleProductLocks = exports.withLock = exports.releaseLock = exports.acquireLock = void 0;
const database_1 = require("../config/database");
const crypto_1 = __importDefault(require("crypto"));
/**
 * Lua script to release a Redis lock safely.
 * Only deletes the key if its value matches the lockValue held by the caller.
 */
const RELEASE_LOCK_LUA = `
if redis.call("get", KEYS[1]) == ARGV[1] then
    return redis.call("del", KEYS[1])
else
    return 0
end
`;
// In-memory fallback lock store for when Redis is unavailable, read-only, or degraded
const inMemoryLocks = new Map();
/**
 * Clean up expired in-memory locks periodically
 */
setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of inMemoryLocks.entries()) {
        if (now >= entry.expiresAt) {
            inMemoryLocks.delete(key);
        }
    }
}, 30000).unref();
function acquireInMemoryLock(key, lockValue, ttlSeconds) {
    const now = Date.now();
    const existing = inMemoryLocks.get(key);
    if (existing && now < existing.expiresAt) {
        return false; // Lock is currently held by another concurrent checkout
    }
    inMemoryLocks.set(key, {
        token: lockValue,
        expiresAt: now + ttlSeconds * 1000,
    });
    return true;
}
function releaseInMemoryLock(key, lockValue) {
    const existing = inMemoryLocks.get(key);
    if (existing && existing.token === lockValue) {
        inMemoryLocks.delete(key);
        return true;
    }
    return false;
}
/**
 * Acquires a distributed lock using Redis SET NX EX, with in-memory fallback.
 * @param key Redis key for the lock (e.g. lock:product:123)
 * @param ttlSeconds Lock TTL in seconds (default: 5)
 * @param retries Number of retry attempts if lock is busy (default: 5)
 * @param delayMs Delay between retries in milliseconds (default: 100)
 * @returns Lock token (UUID) if acquired, or null if failed
 */
const acquireLock = async (key, ttlSeconds = 5, retries = 5, delayMs = 100) => {
    const lockValue = crypto_1.default.randomUUID();
    for (let attempt = 0; attempt <= retries; attempt++) {
        // 1. If Redis client is available and in 'ready' state, attempt distributed lock
        if (database_1.redis && database_1.redis.status === 'ready') {
            try {
                const result = await database_1.redis.set(key, lockValue, 'EX', ttlSeconds, 'NX');
                if (result === 'OK') {
                    return lockValue;
                }
            }
            catch (err) {
                // In case of read-only replica, NOPERM, or network error, fall back to in-memory lock
                const inMemAcquired = acquireInMemoryLock(key, lockValue, ttlSeconds);
                if (inMemAcquired) {
                    return lockValue;
                }
            }
        }
        else {
            // 2. Redis not ready / offline: acquire in-memory lock
            const inMemAcquired = acquireInMemoryLock(key, lockValue, ttlSeconds);
            if (inMemAcquired) {
                return lockValue;
            }
        }
        if (attempt < retries) {
            // Jittered backoff to avoid thundering herd
            const jitter = Math.floor(Math.random() * 50);
            await new Promise((resolve) => setTimeout(resolve, delayMs + jitter));
        }
    }
    // 3. Final resilience check: if lock expired during loop, acquire in memory
    if (acquireInMemoryLock(key, lockValue, ttlSeconds)) {
        return lockValue;
    }
    return null;
};
exports.acquireLock = acquireLock;
/**
 * Releases a distributed Redis lock safely using the Lua script, plus in-memory cleanup.
 * @param key Redis lock key
 * @param lockValue Unique token returned by acquireLock
 * @returns true if released successfully, false otherwise
 */
const releaseLock = async (key, lockValue) => {
    let released = releaseInMemoryLock(key, lockValue);
    if (database_1.redis && database_1.redis.status === 'ready') {
        try {
            const result = await database_1.redis.eval(RELEASE_LOCK_LUA, 1, key, lockValue);
            if (result === 1)
                released = true;
        }
        catch (err) {
            // Degraded mode: silently handled
        }
    }
    return released;
};
exports.releaseLock = releaseLock;
/**
 * Executes a callback within a distributed lock.
 */
const withLock = async (key, ttlSeconds, fn) => {
    const lockValue = await (0, exports.acquireLock)(key, ttlSeconds);
    if (!lockValue) {
        throw new Error(`Failed to acquire distributed lock for '${key}'`);
    }
    try {
        return await fn();
    }
    finally {
        await (0, exports.releaseLock)(key, lockValue);
    }
};
exports.withLock = withLock;
/**
 * Acquires multiple product locks in sorted order to prevent deadlocks.
 */
const acquireMultipleProductLocks = async (productIds, ttlSeconds = 5) => {
    // Sort product IDs consistently to avoid lock order deadlocks
    const sortedIds = [...new Set(productIds)].sort();
    const acquiredLocks = new Map();
    for (const id of sortedIds) {
        const lockKey = `lock:product:${id}`;
        const token = await (0, exports.acquireLock)(lockKey, ttlSeconds, 6, 80);
        if (!token) {
            // Rollback already acquired locks
            for (const [key, val] of acquiredLocks.entries()) {
                await (0, exports.releaseLock)(key, val);
            }
            return null;
        }
        acquiredLocks.set(lockKey, token);
    }
    return acquiredLocks;
};
exports.acquireMultipleProductLocks = acquireMultipleProductLocks;
/**
 * Releases multiple locks acquired by acquireMultipleProductLocks.
 */
const releaseMultipleLocks = async (locks) => {
    for (const [key, val] of locks.entries()) {
        await (0, exports.releaseLock)(key, val);
    }
};
exports.releaseMultipleLocks = releaseMultipleLocks;
