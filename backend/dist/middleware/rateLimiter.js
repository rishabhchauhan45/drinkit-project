"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authLimiter = exports.generalApiLimiter = void 0;
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const database_1 = require("../config/database");
/**
 * Universal Redis Store for express-rate-limit
 * Uses standard atomic INCR + EXPIRE commands without Lua SCRIPT LOAD,
 * guaranteeing 100% compatibility with Upstash Redis, AWS ElastiCache, and local Redis.
 */
class UniversalRedisStore {
    prefix;
    windowMs;
    constructor(prefix, windowMs) {
        this.prefix = prefix;
        this.windowMs = windowMs;
    }
    async increment(key) {
        const redisKey = `${this.prefix}${key}`;
        const ttlSeconds = Math.ceil(this.windowMs / 1000);
        try {
            const hits = await database_1.redis.incr(redisKey);
            if (hits === 1) {
                await database_1.redis.expire(redisKey, ttlSeconds);
            }
            const pttl = await database_1.redis.pttl(redisKey);
            const resetTime = new Date(Date.now() + (pttl > 0 ? pttl : this.windowMs));
            return { totalHits: hits, resetTime };
        }
        catch (err) {
            // Non-blocking graceful fallback if Redis hiccup occurs
            return { totalHits: 1, resetTime: new Date(Date.now() + this.windowMs) };
        }
    }
    async decrement(key) {
        try {
            await database_1.redis.decr(`${this.prefix}${key}`);
        }
        catch { }
    }
    async resetKey(key) {
        try {
            await database_1.redis.del(`${this.prefix}${key}`);
        }
        catch { }
    }
}
/**
 * General API Rate Limiter
 * 100 requests per 1 minute per IP
 */
exports.generalApiLimiter = (0, express_rate_limit_1.default)({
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
exports.authLimiter = (0, express_rate_limit_1.default)({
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
