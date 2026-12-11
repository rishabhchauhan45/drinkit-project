"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ghlDispatchService = void 0;
exports.formatWhatsAppDispatchMessage = formatWhatsAppDispatchMessage;
const database_1 = require("../config/database");
const ghl_1 = require("../config/ghl");
const GHL_TIMEOUT_MS = 8000;
function mapGhlOpportunityStatus(status) {
    const upper = status.toUpperCase();
    if (upper === 'DELIVERED')
        return 'won';
    if (upper === 'CANCELLED')
        return 'lost';
    return 'open';
}
function formatWhatsAppDispatchMessage(input) {
    const shortOrderId = input.orderId.slice(-8).toUpperCase();
    const customer = input.customerName || 'there';
    const normalized = input.status.toUpperCase();
    if (normalized === 'CONFIRMED') {
        return `Hi ${customer}, your DrinkIt order #${shortOrderId} is CONFIRMED! Our cold-store team is packing your chilled items now.`;
    }
    if (normalized === 'OUT_FOR_DELIVERY') {
        const rider = input.riderName || 'Your DrinkIt rider';
        const eta = typeof input.etaMinutes === 'number' && input.etaMinutes > 0 ? `${input.etaMinutes} mins` : 'shortly';
        return `Hi ${customer}, ${rider} is OUT FOR DELIVERY with your DrinkIt order #${shortOrderId}! Estimated arrival: ${eta}.`;
    }
    if (normalized === 'DELIVERED') {
        return `Hi ${customer}, your DrinkIt order #${shortOrderId} has been DELIVERED! Thank you for ordering with DrinkIt.`;
    }
    return `Hi ${customer}, update on your DrinkIt order #${shortOrderId}: status is now ${normalized}.`;
}
async function ghlPost(path, body) {
    const cfg = (0, ghl_1.getGhlConfig)();
    const headers = {
        Authorization: `Bearer ${cfg.privateIntegrationToken}`,
        Version: cfg.apiVersion,
        'Content-Type': 'application/json',
    };
    const response = await fetch(`${cfg.apiBaseUrl}${path}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(GHL_TIMEOUT_MS),
    });
    const rawText = await response.text();
    let parsed = null;
    try {
        parsed = rawText ? JSON.parse(rawText) : {};
    }
    catch {
        parsed = { raw: rawText };
    }
    if (!response.ok) {
        throw new Error(`GHL API ${path} failed with HTTP ${response.status}: ${rawText.slice(0, 240)}`);
    }
    return parsed;
}
exports.ghlDispatchService = {
    /**
     * Upserts a DrinkIt customer in GoHighLevel v2 (`POST /contacts/upsert`) scoped to `locationId`.
     */
    async upsertGhlContact(input) {
        const cfg = (0, ghl_1.getGhlConfig)();
        if (!cfg.isLiveDispatchReady) {
            const mockContactId = `ghl_mock_contact_${input.userId}`;
            console.log(`ℹ️ [GHL Mock] Contact upsert skipped live call (disabled): ${input.name} -> ${mockContactId}`);
            return { ghlContactId: mockContactId, mock: true };
        }
        try {
            const payload = {
                locationId: cfg.locationId,
                name: input.name,
                ...(input.email ? { email: input.email } : {}),
                ...(input.phone ? { phone: input.phone } : {}),
                source: 'DrinkIt',
                tags: ['drinkit', 'customer'],
            };
            const data = await ghlPost('/contacts/upsert', payload);
            const ghlContactId = data?.contact?.id || data?.id || data?.contactId || null;
            return { ghlContactId, mock: false };
        }
        catch (error) {
            console.error(`❌ [GHL] upsertGhlContact error for user ${input.userId}:`, error?.message || error);
            return { ghlContactId: null, mock: false };
        }
    },
    /**
     * Creates or updates an opportunity in `GHL_PIPELINE_ID` and persists `ghl_contact_id` &
     * `ghl_opportunity_id` on the SQL `orders` row when present.
     */
    async syncDispatchOpportunity(input) {
        const cfg = (0, ghl_1.getGhlConfig)();
        let ghlOpportunityId = null;
        let mock = false;
        if (!cfg.isLiveDispatchReady || !cfg.pipelineId) {
            mock = true;
            ghlOpportunityId = `ghl_mock_opp_${input.orderId}`;
            console.log(`ℹ️ [GHL Mock] Opportunity sync (${input.status}) for Order ${input.orderId} -> ${ghlOpportunityId}`);
        }
        else {
            try {
                const payload = {
                    locationId: cfg.locationId,
                    pipelineId: cfg.pipelineId,
                    contactId: input.ghlContactId,
                    name: `DrinkIt Order #${input.orderId.slice(-8).toUpperCase()}`,
                    monetaryValue: Number(input.totalAmount) || 0,
                    status: mapGhlOpportunityStatus(input.status),
                    source: 'DrinkIt',
                    ...(cfg.pipelineStageId ? { pipelineStageId: cfg.pipelineStageId } : {}),
                };
                const data = await ghlPost('/opportunities/upsert', payload);
                ghlOpportunityId = data?.opportunity?.id || data?.id || null;
            }
            catch (error) {
                console.error(`❌ [GHL] syncDispatchOpportunity error for order ${input.orderId}:`, error?.message || error);
            }
        }
        if (input.ghlContactId || ghlOpportunityId) {
            try {
                await database_1.prisma.$executeRaw `
          UPDATE orders
          SET
            ghl_contact_id = COALESCE(${input.ghlContactId}, ghl_contact_id),
            ghl_opportunity_id = COALESCE(${ghlOpportunityId}, ghl_opportunity_id),
            updated_at = NOW()
          WHERE id = ${input.orderId}
        `;
            }
            catch (dbErr) {
                console.warn(`⚠️ [GHL] Non-fatal SQL orders metadata sync warning for ${input.orderId}:`, dbErr?.message);
            }
        }
        return { ghlOpportunityId, mock };
    },
    /**
     * Sends a templated WhatsApp order status message via GHL v2 (`POST /conversations/messages`),
     * strictly deduplicated per `(orderId, status)` inside `webhook_events`.
     */
    async sendWhatsAppOrderUpdate(input) {
        const cfg = (0, ghl_1.getGhlConfig)();
        const normalizedStatus = input.status.toUpperCase();
        const idempotencyKey = `${input.orderId}:${normalizedStatus}`;
        const messageText = formatWhatsAppDispatchMessage({
            orderId: input.orderId,
            status: normalizedStatus,
            customerName: input.customerName,
            riderName: input.riderName,
            etaMinutes: input.etaMinutes,
        });
        const eventPayload = {
            orderId: input.orderId,
            status: normalizedStatus,
            ghlContactId: input.ghlContactId,
            riderName: input.riderName || null,
            etaMinutes: input.etaMinutes ?? null,
            message: messageText,
        };
        // Reserve idempotency slot atomically so concurrent or repeated calls never double-send
        const inserted = await database_1.prisma.$queryRaw `
      INSERT INTO webhook_events (id, provider, idempotency_key, event_type, payload)
      VALUES (
        gen_random_uuid()::text,
        'ghl_outbound',
        ${idempotencyKey},
        ${`whatsapp.${normalizedStatus.toLowerCase()}`},
        ${JSON.stringify(eventPayload)}::jsonb
      )
      ON CONFLICT (provider, idempotency_key) DO NOTHING
      RETURNING id
    `;
        if (inserted.length === 0) {
            console.log(`⏭️ [GHL] Skipping duplicate WhatsApp dispatch for ${idempotencyKey}`);
            return { sent: false, skippedDuplicate: true };
        }
        if (!cfg.isLiveDispatchReady) {
            console.log(`📱 [GHL Mock WhatsApp] (${idempotencyKey}) -> ${messageText}`);
            return { sent: true, mock: true, messageId: `mock_msg_${idempotencyKey}` };
        }
        try {
            const data = await ghlPost('/conversations/messages', {
                type: 'WhatsApp',
                contactId: input.ghlContactId,
                message: messageText,
            });
            const messageId = data?.messageId || data?.id || data?.message?.id || null;
            return { sent: true, mock: false, messageId };
        }
        catch (error) {
            console.error(`❌ [GHL] sendWhatsAppOrderUpdate failed for ${idempotencyKey}:`, error?.message || error);
            // Release lock on transient network/API failure so future retry can recover cleanly
            await database_1.prisma.$executeRaw `
        DELETE FROM webhook_events
        WHERE provider = 'ghl_outbound' AND idempotency_key = ${idempotencyKey}
      `.catch(() => { });
            return { sent: false, mock: false };
        }
    },
    /**
     * End-to-end safe lifecycle handler triggered on CONFIRMED, OUT_FOR_DELIVERY, and DELIVERED.
     * Never throws into caller checkout/status HTTP flows.
     */
    async handleOrderDispatchEvent(orderId, status) {
        const normalizedStatus = status.toUpperCase();
        if (!['CONFIRMED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(normalizedStatus)) {
            return;
        }
        try {
            let customerId = null;
            let customerName = 'Customer';
            let customerEmail = null;
            let customerPhone = null;
            let totalAmount = 0;
            let riderName = null;
            let etaMinutes = null;
            // 1. Try Prisma Order model first (primary app checkout flow)
            const prismaOrder = await database_1.prisma.order.findUnique({
                where: { id: orderId },
                include: {
                    user: { select: { id: true, name: true, email: true, phone: true } },
                    delivery: true,
                    deliveryPartner: { select: { id: true, name: true, phone: true } },
                },
            });
            if (prismaOrder) {
                customerId = prismaOrder.userId;
                customerName = prismaOrder.user?.name || 'Customer';
                customerEmail = prismaOrder.user?.email || null;
                customerPhone = prismaOrder.user?.phone || null;
                totalAmount = prismaOrder.totalAmount;
                riderName = prismaOrder.deliveryPartner?.name || prismaOrder.delivery?.partnerName || null;
                etaMinutes = prismaOrder.delivery?.estimatedTime ?? null;
                // Ensure SQL users/orders projection exists cleanly for GHL metadata + RLS tables
                try {
                    await database_1.prisma.$executeRaw `
            INSERT INTO users (id, email, phone, name, role)
            VALUES (${prismaOrder.userId}, ${customerEmail}, ${customerPhone}, ${customerName}, 'customer')
            ON CONFLICT (id) DO NOTHING
          `;
                    await database_1.prisma.$executeRaw `
            INSERT INTO orders (id, user_id, rider_id, status, subtotal, delivery_fee, gst_amount, total_amount)
            VALUES (
              ${prismaOrder.id},
              ${prismaOrder.userId},
              ${prismaOrder.deliveryPartnerId},
              ${normalizedStatus.toLowerCase()},
              ${Math.max(0, prismaOrder.totalAmount - prismaOrder.deliveryFee - prismaOrder.tax)},
              ${prismaOrder.deliveryFee},
              ${prismaOrder.tax},
              ${prismaOrder.totalAmount}
            )
            ON CONFLICT (id) DO UPDATE SET
              rider_id = COALESCE(EXCLUDED.rider_id, orders.rider_id),
              status = EXCLUDED.status,
              updated_at = NOW()
          `;
                }
                catch {
                    // Non-fatal if projection cannot sync due to unique email/phone clash
                }
            }
            else {
                // 2. Fallback to SQL `orders` + `users` + `dispatch_assignments`
                const rows = await database_1.prisma.$queryRaw `
          SELECT
            o.id AS order_id,
            o.user_id,
            o.total_amount,
            u.name AS customer_name,
            u.email AS customer_email,
            u.phone AS customer_phone,
            r.name AS rider_name,
            da.eta_minutes
          FROM orders o
          JOIN users u ON u.id = o.user_id
          LEFT JOIN users r ON r.id = o.rider_id
          LEFT JOIN dispatch_assignments da ON da.order_id = o.id
          WHERE o.id = ${orderId}
          LIMIT 1
        `;
                if (rows.length === 0) {
                    console.warn(`⚠️ [GHL] Order ${orderId} not found in PostgreSQL; skipping dispatch.`);
                    return;
                }
                const row = rows[0];
                customerId = row.user_id;
                customerName = row.customer_name || 'Customer';
                customerEmail = row.customer_email;
                customerPhone = row.customer_phone;
                totalAmount = Number(row.total_amount) || 0;
                riderName = row.rider_name;
                etaMinutes = row.eta_minutes;
            }
            if (!customerId)
                return;
            const { ghlContactId } = await this.upsertGhlContact({
                userId: customerId,
                name: customerName,
                email: customerEmail,
                phone: customerPhone,
            });
            if (!ghlContactId) {
                console.warn(`⚠️ [GHL] No ghlContactId resolved for order ${orderId}; aborting WhatsApp update.`);
                return;
            }
            await this.syncDispatchOpportunity({
                ghlContactId,
                orderId,
                totalAmount,
                status: normalizedStatus,
                riderName,
                etaMinutes,
            });
            await this.sendWhatsAppOrderUpdate({
                ghlContactId,
                orderId,
                status: normalizedStatus,
                customerName,
                riderName,
                etaMinutes,
            });
        }
        catch (error) {
            console.error(`❌ [GHL] handleOrderDispatchEvent failed for order ${orderId} (${normalizedStatus}):`, error?.message || error);
        }
    },
};
