"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRlsDatabaseUrl = getRlsDatabaseUrl;
exports.normalizeRlsRole = normalizeRlsRole;
exports.assertValidRlsContext = assertValidRlsContext;
exports.buildRlsContextFromUser = buildRlsContextFromUser;
exports.withRlsTransaction = withRlsTransaction;
exports.runWithRlsClient = runWithRlsClient;
exports.closeRlsPools = closeRlsPools;
const pg_1 = require("pg");
const ALLOWED_ROLES = new Set(['customer', 'rider', 'admin']);
const SAFE_USER_ID_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/;
const poolCache = new Map();
/**
 * Resolves the PostgreSQL connection string used for RLS-aware operations.
 *
 * Why a dedicated non-superuser role matters:
 * PostgreSQL table owners and roles with `BYPASSRLS` (such as Neon's `neondb_owner`
 * or local `postgres` superuser) skip Row-Level Security even with `FORCE ROW LEVEL SECURITY`.
 * Configure `DATABASE_RLS_URL` to connect as `drinkit_app_user` (created in migration 002 with
 * `NOBYPASSRLS`) so every production query enforces RLS automatically at the DB engine level.
 */
function getRlsDatabaseUrl() {
    return process.env.DATABASE_RLS_URL || process.env.DATABASE_URL || '';
}
/**
 * Normalizes application / JWT role names (e.g. USER, DELIVERY_PARTNER, ADMIN)
 * to PostgreSQL RLS session roles ('customer' | 'rider' | 'admin').
 */
function normalizeRlsRole(rawRole) {
    const value = String(rawRole || '').trim().toUpperCase();
    if (value === 'ADMIN')
        return 'admin';
    if (value === 'DELIVERY_PARTNER' || value === 'RIDER')
        return 'rider';
    if (value === 'USER' || value === 'CUSTOMER')
        return 'customer';
    throw new Error(`Invalid RLS role: "${String(rawRole)}"`);
}
/**
 * Strictly validates `RlsContext` (`userId` and `role`) before binding session settings.
 */
function assertValidRlsContext(ctx) {
    if (!ctx || typeof ctx !== 'object') {
        throw new Error('RLS context is required');
    }
    const userId = String(ctx.userId || '').trim();
    if (!SAFE_USER_ID_REGEX.test(userId)) {
        throw new Error('Invalid RLS userId: must be alphanumeric/UUID/CUID (1-128 chars)');
    }
    const role = String(ctx.role || '').trim().toLowerCase();
    if (!ALLOWED_ROLES.has(role)) {
        throw new Error(`Invalid RLS role "${role}": must be customer, rider, or admin`);
    }
    return {
        userId,
        role: role,
    };
}
/**
 * Safely derives an `RlsContext` from an authenticated Express `req.user` object.
 */
function buildRlsContextFromUser(user) {
    if (!user)
        return null;
    const rawId = user.id || user.userId;
    if (!rawId)
        return null;
    return assertValidRlsContext({
        userId: String(rawId),
        role: normalizeRlsRole(user.role || 'USER'),
    });
}
/**
 * Runs a Prisma transaction with transaction-local PostgreSQL RLS session variables:
 * `app.current_user_id` and `app.current_role`.
 */
async function withRlsTransaction(prismaClient, ctx, fn, options = {}) {
    const validated = assertValidRlsContext(ctx);
    const useAppRole = options.asAppUser === true;
    return prismaClient.$transaction(async (tx) => {
        if (useAppRole) {
            await tx.$executeRawUnsafe('SET LOCAL ROLE drinkit_app_user');
        }
        await tx.$executeRaw `SELECT set_config('app.current_user_id', ${validated.userId}, true)`;
        await tx.$executeRaw `SELECT set_config('app.current_role', ${validated.role}, true)`;
        return fn(tx);
    }, { timeout: 30000 });
}
function getOrCreatePool(connectionString) {
    if (!connectionString) {
        throw new Error('DATABASE_RLS_URL or DATABASE_URL must be configured for pg RLS client');
    }
    let pool = poolCache.get(connectionString);
    if (!pool) {
        const needsSsl = connectionString.includes('sslmode=require') ||
            connectionString.includes('neon.tech');
        pool = new pg_1.Pool({
            connectionString,
            max: 10,
            idleTimeoutMillis: 15000,
            ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
        });
        poolCache.set(connectionString, pool);
    }
    return pool;
}
/**
 * Runs raw `pg` queries inside an explicit BEGIN/COMMIT transaction with
 * `app.current_user_id` and `app.current_role` scoped locally to the transaction.
 */
async function runWithRlsClient(ctx, fn, options = {}) {
    const validated = assertValidRlsContext(ctx);
    const connStr = options.connectionString || getRlsDatabaseUrl();
    const pool = getOrCreatePool(connStr);
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        if (options.asAppUser) {
            await client.query('SET LOCAL ROLE drinkit_app_user');
        }
        await client.query("SELECT set_config('app.current_user_id', $1, true)", [validated.userId]);
        await client.query("SELECT set_config('app.current_role', $1, true)", [validated.role]);
        const result = await fn(client);
        await client.query('COMMIT');
        return result;
    }
    catch (err) {
        await client.query('ROLLBACK').catch(() => { });
        throw err;
    }
    finally {
        client.release();
    }
}
/**
 * Closes cached `pg` pools cleanly during shutdown or test teardown.
 */
async function closeRlsPools() {
    const pools = Array.from(poolCache.values());
    poolCache.clear();
    await Promise.all(pools.map((pool) => pool.end().catch(() => { })));
}
