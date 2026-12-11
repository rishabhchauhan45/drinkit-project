import crypto from 'crypto';
import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { getGhlConfig } from '../config/ghl';
import { emitOrderUpdate } from './socket';
import { sendOrderStatusEmail } from '../services/emailNotificationService';

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyWebhookAuth(req: Request, secret: string): boolean {
  if (!secret) return true;

  const headerSecret = String(req.headers['x-ghl-webhook-secret'] || '').trim();
  if (headerSecret && safeTimingEqual(headerSecret, secret)) {
    return true;
  }

  const signature = String(
    req.headers['x-ghl-signature'] || req.headers['x-wh-signature'] || ''
  ).trim();

  if (!signature) return false;

  const rawBody = (req as any).rawBody
    ? String((req as any).rawBody)
    : JSON.stringify(req.body || {});
  const expectedHex = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedPrefixed = `sha256=${expectedHex}`;

  return safeTimingEqual(signature, expectedHex) || safeTimingEqual(signature, expectedPrefixed);
}

function normalizeWebhookDeliveryStatus(rawValue: unknown): 'OUT_FOR_DELIVERY' | 'DELIVERED' | null {
  const normalized = String(rawValue || '')
    .trim()
    .toUpperCase()
    .replace(/[\s.-]+/g, '_');

  if (
    normalized === 'OUT_FOR_DELIVERY' ||
    normalized === 'ORDER_OUT_FOR_DELIVERY' ||
    normalized === 'DISPATCHED' ||
    normalized === 'IN_TRANSIT'
  ) {
    return 'OUT_FOR_DELIVERY';
  }

  if (
    normalized === 'DELIVERED' ||
    normalized === 'ORDER_DELIVERED' ||
    normalized === 'COMPLETED'
  ) {
    return 'DELIVERED';
  }

  return null;
}

export const ghlWebhookController = {
  /**
   * POST /api/webhooks/ghl
   * Receives verified GoHighLevel webhook events, deduplicates them in `webhook_events`,
   * and updates `orders` & `dispatch_assignments` (and Prisma Order/Delivery if present).
   */
  async handleGhlWebhook(req: Request, res: Response) {
    try {
      const cfg = getGhlConfig();
      if (!verifyWebhookAuth(req, cfg.webhookSecret)) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized: invalid or missing GHL webhook signature/secret',
        });
      }

      const body: Record<string, any> = req.body && typeof req.body === 'object' ? req.body : {};
      const orderId = String(
        body.orderId || body.order_id || body.customData?.orderId || body.opportunity?.orderId || ''
      ).trim();

      const eventType = String(body.eventType || body.type || body.event || 'delivery.update').trim();
      const eventId = String(body.eventId || body.id || body.webhookId || req.headers['x-ghl-event-id'] || '').trim();
      const timestamp = String(body.timestamp || body.createdAt || body.dateAdded || '').trim();

      const idempotencyKey =
        eventId || `${orderId || 'unknown'}:${eventType}:${timestamp || 'na'}`;

      const inserted = await prisma.$queryRaw<Array<{ id: string }>>`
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

      const mappedStatus =
        normalizeWebhookDeliveryStatus(body.status || body.deliveryStatus || body.customData?.status) ||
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

      const updatedOrders = await prisma.$executeRaw`
        UPDATE orders
        SET status = ${sqlOrderStatus}, updated_at = NOW()
        WHERE id = ${orderId}
      `;

      const updatedDispatches = await prisma.$executeRaw`
        UPDATE dispatch_assignments
        SET
          status = ${sqlDispatchStatus},
          delivered_at = CASE WHEN ${mappedStatus === 'DELIVERED'} THEN COALESCE(delivered_at, NOW()) ELSE delivered_at END
        WHERE order_id = ${orderId}
      `;

      // Also sync Prisma Order & Delivery tables if this order exists in the Prisma schema
      const prismaOrderUpdate = await prisma.order.updateMany({
        where: { id: orderId },
        data: { status: mappedStatus },
      });

      await prisma.delivery.updateMany({
        where: { orderId },
        data: {
          status: mappedStatus === 'DELIVERED' ? 'DELIVERED' : 'IN_TRANSIT',
          ...(mappedStatus === 'DELIVERED' ? { completedAt: new Date() } : {}),
        },
      });

      try {
        emitOrderUpdate(orderId, {
          status: mappedStatus,
          message: `Order update received via GHL webhook: ${mappedStatus}`,
        });
      } catch {
        // Socket server may not be initialized in unit/integration test runs
      }

      sendOrderStatusEmail(orderId, mappedStatus).catch(console.error);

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
    } catch (error: any) {
      console.error('❌ [GHL Webhook] Handler error:', error);
      return res.status(500).json({
        success: false,
        error: error?.message || 'Failed to process GHL webhook',
      });
    }
  },
};
