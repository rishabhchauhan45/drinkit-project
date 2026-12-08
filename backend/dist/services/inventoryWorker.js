"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stopInventoryWorker = exports.startInventoryWorker = exports.cleanupExpiredReservations = exports.restoreOrderInventory = void 0;
const database_1 = require("../config/database");
const Product_1 = require("../models/Product");
const socket_1 = require("../controllers/socket");
const audit_1 = require("../utils/audit");
const cache_1 = require("../utils/cache");
/**
 * Restores reserved inventory for an order and marks it as CANCELLED.
 */
const restoreOrderInventory = async (orderId, reason = 'Payment window expired (10 mins)') => {
    try {
        const order = await database_1.prisma.order.findUnique({
            where: { id: orderId }
        });
        if (!order)
            return false;
        // Only restore if the order is still PENDING
        if (order.status !== 'PENDING' || order.paymentStatus === 'PAID') {
            return false;
        }
        const items = Array.isArray(order.products) ? order.products : [];
        // Restore stock in MongoDB
        for (const item of items) {
            if (item.productId && item.quantity) {
                await Product_1.Product.findByIdAndUpdate(item.productId, {
                    $inc: { stock: item.quantity }
                }).catch((err) => {
                    console.error(`[InventoryWorker] Failed to restore stock for product ${item.productId}:`, err);
                });
            }
        }
        // Cancel order in PostgreSQL
        await database_1.prisma.order.update({
            where: { id: orderId },
            data: {
                status: 'CANCELLED'
            }
        });
        // Delete Redis reservation key
        await database_1.redis.del(`reservation:${orderId}`).catch(() => { });
        // Invalidate product cache
        await (0, cache_1.invalidateProductCache)();
        // Emit live WebSocket update
        (0, socket_1.emitOrderUpdate)(orderId, {
            status: 'CANCELLED',
            message: `Order cancelled: ${reason}`
        });
        // Log to AuditLog
        await audit_1.auditLogger.log(order.userId, 'INVENTORY_RELEASE_TIMEOUT', {
            orderId,
            reason,
            restoredItems: items
        });
        console.log(`⏱️ [InventoryWorker] Expired reservation for order #${orderId.slice(-6).toUpperCase()} released and stock restored.`);
        return true;
    }
    catch (error) {
        console.error(`[InventoryWorker] Error restoring inventory for order ${orderId}:`, error);
        return false;
    }
};
exports.restoreOrderInventory = restoreOrderInventory;
/**
 * Sweeps for orders pending for more than 10 minutes and cleans up reservations.
 */
const cleanupExpiredReservations = async () => {
    try {
        const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
        const expiredOrders = await database_1.prisma.order.findMany({
            where: {
                status: 'PENDING',
                paymentStatus: 'PENDING',
                createdAt: { lt: tenMinutesAgo }
            },
            take: 50
        });
        if (expiredOrders.length > 0) {
            console.log(`[InventoryWorker] Found ${expiredOrders.length} expired pending orders. Restoring stock...`);
            for (const order of expiredOrders) {
                await (0, exports.restoreOrderInventory)(order.id);
            }
        }
    }
    catch (err) {
        const msg = err?.message || String(err);
        if (msg.includes("Can't reach database server") || err?.name === 'PrismaClientInitializationError') {
            console.warn('⚠️ [InventoryWorker] Sweep skipped (PostgreSQL unavailable/cold-starting).');
        }
        else {
            console.error('[InventoryWorker] Error in cleanupExpiredReservations sweep:', msg);
        }
    }
};
exports.cleanupExpiredReservations = cleanupExpiredReservations;
let workerInterval = null;
/**
 * Starts the background inventory cleanup worker.
 */
const startInventoryWorker = (intervalMs = 60000) => {
    if (workerInterval)
        return;
    // Run initial sweep
    (0, exports.cleanupExpiredReservations)();
    // Run periodic sweeps
    workerInterval = setInterval(exports.cleanupExpiredReservations, intervalMs);
    console.log(`✅ Inventory expiration cleanup worker running (interval: ${intervalMs / 1000}s)`);
};
exports.startInventoryWorker = startInventoryWorker;
const stopInventoryWorker = () => {
    if (workerInterval) {
        clearInterval(workerInterval);
        workerInterval = null;
    }
};
exports.stopInventoryWorker = stopInventoryWorker;
