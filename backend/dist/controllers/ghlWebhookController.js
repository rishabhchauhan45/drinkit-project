"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ghlWebhookController = void 0;
const crypto_1 = __importDefault(require("crypto"));
const database_1 = require("../config/database");
const ghl_1 = require("../config/ghl");
const socket_1 = require("./socket");
const emailNotificationService_1 = require("../services/emailNotificationService");
function safeTimingEqual(a, b) {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length)
        return false;
    return crypto_1.default.timingSafeEqual(bufA, bufB);
}
function verifyWebhookAuth(req, secret) {
    if (!secret)
        return true;
    const headerSecret = String(req.headers['x-ghl-webhook-secret'] || '').trim();
    if (headerSecret && safeTimingEqual(headerSecret, secret)) {
        return true;
    }
    const signature = String(req.headers['x-ghl-signature'] || req.headers['x-wh-signature'] || '').trim();
    if (!signature)
        return false;
    const rawBody = req.rawBody
        ? String(req.rawBody)
        : JSON.stringify(req.body || {});
    const expectedHex = crypto_1.default.createHmac('sha256', secret).update(rawBody).digest('hex');
    const expectedPrefixed = `sha256=${expectedHex}`;
    return safeTimingEqual(signature, expectedHex) || safeTimingEqual(signature, expectedPrefixed);
}
function normalizeWebhookDeliveryStatus(rawValue) {
    const normalized = String(rawValue || '')
        .trim()
        .toUpperCase()
        .replace(/[\s.-]+/g, '_');
    if (normalized === 'OUT_FOR_DELIVERY' ||
        normalized === 'ORDER_OUT_FOR_DELIVERY' ||
        normalized === 'DISPATCHED' ||
        normalized === 'IN_TRANSIT') {
        return 'OUT_FOR_DELIVERY';
    }
    if (normalized === 'DELIVERED' ||
        normalized === 'ORDER_DELIVERED' ||
        normalized === 'COMPLETED') {
        return 'DELIVERED';
    }
    return null;
}
exports.ghlWebhookController = {
    /**
     * POST /api/webhooks/ghl
     * Receives verified GoHighLevel webhook events, deduplicates them in `webhook_events`,
     * and updates `orders` & `dispatch_assignments` (and Prisma Order/Delivery if present).
     */
    async handleGhlWebhook(req, res) {
        try {
            const cfg = (0, ghl_1.getGhlConfig)();
            if (!verifyWebhookAuth(req, cfg.webhookSecret)) {
                return res.status(401).json({
                    success: false,
                    error: 'Unauthorized: invalid or missing GHL webhook signature/secret',
                });
            }
            const body = req.body && typeof req.body === 'object' ? req.body : {};
            const orderId = String(body.orderId || body.order_id || body.customData?.orderId || body.opportunity?.orderId || '').trim();
            const eventType = String(body.eventType || body.type || body.event || 'delivery.update').trim();
            const eventId = String(body.eventId || body.id || body.webhookId || req.headers['x-ghl-event-id'] || '').trim();
            const timestamp = String(body.timestamp || body.createdAt || body.dateAdded || '').trim();
            const idempotencyKey = eventId || `${orderId || 'unknown'}:${eventType}:${timestamp || 'na'}`;
            const inserted = await database_1.prisma.$queryRaw `
        INSERT INTO webhook_events (id, provider, idempotency_key, event_type, payload)
        VALUES (
          gen_random_uuid()::text,
          'ghl_inbound',
          ${idempotencyKey},
          ${eventType},
          ${JSON.stringify(body)}::jsonb
        )
        ON CONFLICT (provider, idempotency_key) DO NOTHING
        RETURNING id
      `;
            if (inserted.length === 0) {
                return res.status(200).json({
                    success: true,
                    deduplicated: true,
                    idempotencyKey,
                    message: 'Duplicate webhook event ignored',
                });
            }
            const mappedStatus = normalizeWebhookDeliveryStatus(body.status || body.deliveryStatus || body.customData?.status) ||
                normalizeWebhookDeliveryStatus(eventType);
            if (!orderId || !mappedStatus) {
                return res.status(200).json({
                    success: true,
                    deduplicated: false,
                    processed: false,
                    idempotencyKey,
                    message: 'Webhook recorded; no mapped order delivery transition required',
                });
            }
            const sqlOrderStatus = mappedStatus.toLowerCase();
            const sqlDispatchStatus = mappedStatus === 'DELIVERED' ? 'delivered' : 'in_transit';
            const updatedOrders = await database_1.prisma.$executeRaw `
        UPDATE orders
        SET status = ${sqlOrderStatus}, updated_at = NOW()
        WHERE id = ${orderId}
      `;
            const updatedDispatches = await database_1.prisma.$executeRaw `
        UPDATE dispatch_assignments
        SET
          status = ${sqlDispatchStatus},
          delivered_at = CASE WHEN ${mappedStatus === 'DELIVERED'} THEN COALESCE(delivered_at, NOW()) ELSE delivered_at END
        WHERE order_id = ${orderId}
      `;
            // Also sync Prisma Order & Delivery tables if this order exists in the Prisma schema
            const prismaOrderUpdate = await database_1.prisma.order.updateMany({
                where: { id: orderId },
                data: { status: mappedStatus },
            });
            await database_1.prisma.delivery.updateMany({
                where: { orderId },
                data: {
                    status: mappedStatus === 'DELIVERED' ? 'DELIVERED' : 'IN_TRANSIT',
                    ...(mappedStatus === 'DELIVERED' ? { completedAt: new Date() } : {}),
                },
            });
            try {
                (0, socket_1.emitOrderUpdate)(orderId, {
                    status: mappedStatus,
                    message: `Order update received via GHL webhook: ${mappedStatus}`,
                });
            }
            catch {
                // Socket server may not be initialized in unit/integration test runs
            }
            (0, emailNotificationService_1.sendOrderStatusEmail)(orderId, mappedStatus).catch(console.error);
            return res.status(200).json({
                success: true,
                deduplicated: false,
                processed: true,
                idempotencyKey,
                orderId,
                status: mappedStatus,
                updated: {
                    sqlOrders: updatedOrders,
                    dispatchAssignments: updatedDispatches,
                    prismaOrders: prismaOrderUpdate.count,
                },
            });
        }
        catch (error) {
            console.error('❌ [GHL Webhook] Handler error:', error);
            return res.status(500).json({
                success: false,
                error: error?.message || 'Failed to process GHL webhook',
            });
        }
    },
};
