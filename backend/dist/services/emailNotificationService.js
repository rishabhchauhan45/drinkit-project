"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendOrderStatusEmail = sendOrderStatusEmail;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const database_1 = require("../config/database");
const mailer_1 = require("../config/mailer");
function escapeHtml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
function buildOrderEmailContent(ctx, status, hasInvoiceAttachment) {
    const shortId = ctx.orderId.slice(-6).toUpperCase();
    const safeName = escapeHtml(ctx.customerName);
    const totalFormatted = `₹${ctx.totalAmount.toFixed(2)}`;
    if (status === 'CONFIRMED') {
        const subject = `DrinkIt Order Confirmed #${shortId}${hasInvoiceAttachment ? ' — Tax Invoice Attached' : ''}`;
        const text = `Hello ${ctx.customerName},\n\n` +
            `Your DrinkIt order #${shortId} is CONFIRMED! Our cold-store team is packing your chilled items now.\n` +
            `Total Paid: ${totalFormatted}\n` +
            (hasInvoiceAttachment ? 'Your GST Tax Invoice PDF is attached.\n\n' : '\n') +
            `Cheers,\nTeam DrinkIt`;
        const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #f8fafc; border: 1px solid #1e293b; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #10b981, #06b6d4); padding: 20px 24px;">
          <h1 style="margin: 0; font-size: 22px; color: #020617;">DrinkIt • Order Confirmed</h1>
        </div>
        <div style="padding: 24px;">
          <p style="margin-top: 0;">Hi <strong>${safeName}</strong>,</p>
          <p>Great news! Your order <strong>#${shortId}</strong> is confirmed and our cold-store hub is packing your chilled items for express dispatch.</p>
          <div style="background: #1e293b; border-radius: 8px; padding: 16px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Order ID:</strong> #${shortId}</p>
            <p style="margin: 4px 0;"><strong>Status:</strong> Confirmed &amp; Packing</p>
            <p style="margin: 4px 0;"><strong>Total Amount:</strong> ${totalFormatted}</p>
          </div>
          ${hasInvoiceAttachment ? '<p>Your official GST Tax Invoice is attached to this email.</p>' : ''}
          <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">DrinkIt Beverages Private Limited • Please enjoy responsibly (21+).</p>
        </div>
      </div>
    `;
        return { subject, text, html };
    }
    if (status === 'OUT_FOR_DELIVERY') {
        const rider = ctx.riderName || 'Your assigned DrinkIt rider';
        const etaText = typeof ctx.etaMinutes === 'number' && ctx.etaMinutes > 0 ? `${ctx.etaMinutes} mins` : 'soon';
        const subject = `DrinkIt Order #${shortId} is Out for Delivery (ETA ${etaText})`;
        const text = `Hello ${ctx.customerName},\n\n` +
            `${rider} is on the way with your DrinkIt order #${shortId}! Estimated arrival: ${etaText}.\n` +
            `Order Total: ${totalFormatted}\n\n` +
            `Cheers,\nTeam DrinkIt`;
        const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #f8fafc; border: 1px solid #1e293b; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #06b6d4, #3b82f6); padding: 20px 24px;">
          <h1 style="margin: 0; font-size: 22px; color: #020617;">DrinkIt • Rider On The Way</h1>
        </div>
        <div style="padding: 24px;">
          <p style="margin-top: 0;">Hi <strong>${safeName}</strong>,</p>
          <p>Your chilled order <strong>#${shortId}</strong> is <strong>OUT FOR DELIVERY</strong>!</p>
          <div style="background: #1e293b; border-radius: 8px; padding: 16px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Rider:</strong> ${escapeHtml(rider)}</p>
            <p style="margin: 4px 0;"><strong>Estimated Arrival:</strong> ${escapeHtml(etaText)}</p>
            <p style="margin: 4px 0;"><strong>Order Total:</strong> ${totalFormatted}</p>
          </div>
          <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">DrinkIt Beverages Private Limited • Please keep a valid ID ready if requested at doorstep.</p>
        </div>
      </div>
    `;
        return { subject, text, html };
    }
    // DELIVERED
    const subject = `DrinkIt Order #${shortId} Delivered — Enjoy Responsibly!`;
    const text = `Hello ${ctx.customerName},\n\n` +
        `Your DrinkIt order #${shortId} has been DELIVERED. Total: ${totalFormatted}.\n` +
        (hasInvoiceAttachment ? 'Your GST Tax Invoice PDF is attached for your records.\n\n' : '\n') +
        `Cheers,\nTeam DrinkIt`;
    const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #f8fafc; border: 1px solid #1e293b; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #10b981, #22c55e); padding: 20px 24px;">
        <h1 style="margin: 0; font-size: 22px; color: #020617;">DrinkIt • Order Delivered</h1>
      </div>
      <div style="padding: 24px;">
        <p style="margin-top: 0;">Hi <strong>${safeName}</strong>,</p>
        <p>Your order <strong>#${shortId}</strong> has been delivered! Thanks for choosing DrinkIt for 12-minute chilled dispatch.</p>
        <div style="background: #1e293b; border-radius: 8px; padding: 16px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Order ID:</strong> #${shortId}</p>
          <p style="margin: 4px 0;"><strong>Status:</strong> Delivered</p>
          <p style="margin: 4px 0;"><strong>Total:</strong> ${totalFormatted}</p>
        </div>
        ${hasInvoiceAttachment ? '<p>Your GST Tax Invoice PDF is attached for your records.</p>' : ''}
        <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">DrinkIt Beverages Private Limited • Drink responsibly.</p>
      </div>
    </div>
  `;
    return { subject, text, html };
}
async function resolveOrderEmailContext(orderId) {
    const prismaOrder = await database_1.prisma.order.findUnique({
        where: { id: orderId },
        include: {
            user: { select: { name: true, email: true } },
            delivery: true,
            deliveryPartner: { select: { name: true } },
        },
    });
    if (prismaOrder?.user?.email) {
        return {
            orderId: prismaOrder.id,
            customerName: prismaOrder.user.name || 'Customer',
            customerEmail: prismaOrder.user.email,
            totalAmount: prismaOrder.totalAmount,
            riderName: prismaOrder.deliveryPartner?.name || prismaOrder.delivery?.partnerName || null,
            etaMinutes: prismaOrder.delivery?.estimatedTime ?? null,
        };
    }
    const sqlRows = await database_1.prisma.$queryRaw `
    SELECT
      o.id AS order_id,
      o.total_amount,
      u.name AS customer_name,
      u.email AS customer_email,
      r.name AS rider_name,
      da.eta_minutes
    FROM orders o
    JOIN users u ON u.id = o.user_id
    LEFT JOIN users r ON r.id = o.rider_id
    LEFT JOIN dispatch_assignments da ON da.order_id = o.id
    WHERE o.id = ${orderId}
    LIMIT 1
  `;
    if (sqlRows.length === 0 || !sqlRows[0].customer_email) {
        return null;
    }
    return {
        orderId: sqlRows[0].order_id,
        customerName: sqlRows[0].customer_name || 'Customer',
        customerEmail: sqlRows[0].customer_email,
        totalAmount: Number(sqlRows[0].total_amount) || 0,
        riderName: sqlRows[0].rider_name,
        etaMinutes: sqlRows[0].eta_minutes,
    };
}
/**
 * Sends a branded transactional order status email (`CONFIRMED`, `OUT_FOR_DELIVERY`, `DELIVERED`)
 * via Gmail SMTP when configured, logs `[Email Mock]` safely in local dev when disabled/unconfigured,
 * deduplicates via `webhook_events` (`provider = 'email_outbound'`), and never throws into order flows.
 */
async function sendOrderStatusEmail(orderId, status, explicitPdfPath) {
    const normalizedStatus = status.toUpperCase();
    if (!['CONFIRMED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(normalizedStatus)) {
        return { sent: false, reason: `unsupported_status:${normalizedStatus}` };
    }
    const idempotencyKey = `${orderId}:${normalizedStatus}`;
    try {
        const orderCtx = await resolveOrderEmailContext(orderId);
        if (!orderCtx) {
            return { sent: false, reason: 'order_or_email_not_found' };
        }
        const invoicePath = explicitPdfPath || path_1.default.join(process.cwd(), 'public', 'invoices', `invoice-${orderId}.pdf`);
        const hasInvoiceFile = fs_1.default.existsSync(invoicePath);
        const { subject, text, html } = buildOrderEmailContent(orderCtx, normalizedStatus, hasInvoiceFile);
        const cfg = (0, mailer_1.getMailerConfig)();
        const payloadSnapshot = {
            orderId,
            status: normalizedStatus,
            to: orderCtx.customerEmail,
            subject,
            invoicePath: hasInvoiceFile ? invoicePath : null,
            mock: !cfg.isReady,
        };
        // Deduplicate via webhook_events so retries never send duplicate emails
        const inserted = await database_1.prisma.$queryRaw `
      INSERT INTO webhook_events (id, provider, idempotency_key, event_type, payload)
      VALUES (
        gen_random_uuid()::text,
        'email_outbound',
        ${idempotencyKey},
        ${`email.${normalizedStatus.toLowerCase()}`},
        ${JSON.stringify(payloadSnapshot)}::jsonb
      )
      ON CONFLICT (provider, idempotency_key) DO NOTHING
      RETURNING id
    `;
        if (inserted.length === 0) {
            console.log(`⏭️ [Email Notification] Skipping duplicate email for ${idempotencyKey}`);
            return { sent: false, skippedDuplicate: true, to: orderCtx.customerEmail, subject };
        }
        if (!cfg.isReady) {
            const reason = !cfg.enabled ? 'EMAIL_ENABLED!=true' : 'missing SMTP_USER or SMTP_PASS';
            console.log(`📧 [Email Mock] (${reason}) To: ${orderCtx.customerEmail} | Subject: "${subject}" | Order: ${orderId} | Status: ${normalizedStatus} | Invoice: ${hasInvoiceFile ? invoicePath : 'none'}`);
            return {
                sent: true,
                mock: true,
                to: orderCtx.customerEmail,
                subject,
                invoicePath: hasInvoiceFile ? invoicePath : null,
            };
        }
        try {
            const transporter = (0, mailer_1.createMailerTransporter)(cfg);
            const shortId = orderId.slice(-6).toUpperCase();
            const info = await transporter.sendMail({
                from: cfg.from,
                to: orderCtx.customerEmail,
                subject,
                text,
                html,
                ...(hasInvoiceFile
                    ? {
                        attachments: [
                            {
                                filename: `DrinkIt-Invoice-${shortId}.pdf`,
                                path: invoicePath,
                            },
                        ],
                    }
                    : {}),
            });
            console.log(`📧 [Email Notification] Sent '${normalizedStatus}' email to ${orderCtx.customerEmail} for order #${shortId}`);
            return {
                sent: true,
                mock: false,
                to: orderCtx.customerEmail,
                subject,
                invoicePath: hasInvoiceFile ? invoicePath : null,
                messageId: info?.messageId || null,
            };
        }
        catch (smtpErr) {
            const errMessage = String(smtpErr?.message || smtpErr);
            const isAuthFailure = errMessage.includes('535') ||
                smtpErr?.responseCode === 535 ||
                smtpErr?.code === 'EAUTH';
            if (isAuthFailure) {
                console.warn(`⚠️ [Email Notification] Gmail SMTP authentication failed (535) for ${cfg.user}. ` +
                    'Use a 16-character Google App Password (without spaces) with 2-Step Verification enabled on your Gmail account.');
            }
            else {
                console.warn(`⚠️ [Email Notification] SMTP dispatch failed for ${idempotencyKey}:`, errMessage);
            }
            // Release idempotency slot on transient SMTP error so future retries can recover cleanly
            await database_1.prisma.$executeRaw `
        DELETE FROM webhook_events
        WHERE provider = 'email_outbound' AND idempotency_key = ${idempotencyKey}
      `.catch(() => { });
            return {
                sent: false,
                mock: false,
                reason: errMessage,
                to: orderCtx.customerEmail,
                subject,
                invoicePath: hasInvoiceFile ? invoicePath : null,
            };
        }
    }
    catch (err) {
        console.warn(`⚠️ [Email Notification] Non-fatal error for ${idempotencyKey}:`, err?.message || err);
        return { sent: false, reason: err?.message || String(err) };
    }
}
