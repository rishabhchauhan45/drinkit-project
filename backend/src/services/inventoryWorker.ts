import { prisma, redis } from '../config/database';
import { Product } from '../models/Product';
import { emitOrderUpdate } from '../controllers/socket';
import { auditLogger } from '../utils/audit';
import { invalidateProductCache } from '../utils/cache';

/**
 * Restores reserved inventory for an order and marks it as CANCELLED.
 */
export const restoreOrderInventory = async (orderId: string, reason: string = 'Payment window expired (10 mins)'): Promise<boolean> => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId }
    });

    if (!order) return false;

    // Only restore if the order is still PENDING
    if (order.status !== 'PENDING' || order.paymentStatus === 'PAID') {
      return false;
    }

    const items = Array.isArray(order.products) ? (order.products as any[]) : [];

    // Restore stock in MongoDB
    for (const item of items) {
      if (item.productId && item.quantity) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: item.quantity }
        }).catch((err) => {
          console.error(`[InventoryWorker] Failed to restore stock for product ${item.productId}:`, err);
        });
      }
    }

    // Cancel order in PostgreSQL
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'CANCELLED'
      }
    });

    // Delete Redis reservation key
    await redis.del(`reservation:${orderId}`).catch(() => {});

    // Invalidate product cache
    await invalidateProductCache();

    // Emit live WebSocket update
    emitOrderUpdate(orderId, {
      status: 'CANCELLED',
      message: `Order cancelled: ${reason}`
    });

    // Log to AuditLog
    await auditLogger.log(order.userId, 'INVENTORY_RELEASE_TIMEOUT', {
      orderId,
      reason,
      restoredItems: items
    });

    console.log(`⏱️ [InventoryWorker] Expired reservation for order #${orderId.slice(-6).toUpperCase()} released and stock restored.`);
    return true;
  } catch (error) {
    console.error(`[InventoryWorker] Error restoring inventory for order ${orderId}:`, error);
    return false;
  }
};

/**
 * Sweeps for orders pending for more than 10 minutes and cleans up reservations.
 */
export const cleanupExpiredReservations = async () => {
  try {
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

    const expiredOrders = await prisma.order.findMany({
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
        await restoreOrderInventory(order.id);
      }
    }
  } catch (err: any) {
    const msg = err?.message || String(err);
    if (msg.includes("Can't reach database server") || err?.name === 'PrismaClientInitializationError') {
      console.warn('⚠️ [InventoryWorker] Sweep skipped (PostgreSQL unavailable/cold-starting).');
    } else {
      console.error('[InventoryWorker] Error in cleanupExpiredReservations sweep:', msg);
    }
  }
};

let workerInterval: NodeJS.Timeout | null = null;

/**
 * Starts the background inventory cleanup worker.
 */
export const startInventoryWorker = (intervalMs: number = 60000) => {
  if (workerInterval) return;

  // Run initial sweep
  cleanupExpiredReservations();

  // Run periodic sweeps
  workerInterval = setInterval(cleanupExpiredReservations, intervalMs);
  console.log(`✅ Inventory expiration cleanup worker running (interval: ${intervalMs / 1000}s)`);
};

export const stopInventoryWorker = () => {
  if (workerInterval) {
    clearInterval(workerInterval);
    workerInterval = null;
  }
};

