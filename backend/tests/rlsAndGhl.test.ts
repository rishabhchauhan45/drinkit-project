import 'dotenv/config';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import app from '../src/app';
import { prisma } from '../src/config/database';
import { getMailerConfig } from '../src/config/mailer';
import {
  assertValidRlsContext,
  closeRlsPools,
  runWithRlsClient,
  withRlsTransaction,
} from '../src/db/rlsContext';
import { ghlDispatchService } from '../src/services/ghlDispatchService';
import { sendOrderStatusEmail } from '../src/services/emailNotificationService';

describe('PostgreSQL RLS Isolation & GoHighLevel Dispatch Automation', () => {
  const runTag = `jest_sec_${Date.now()}`;
  const customerA = `${runTag}_cust_a`;
  const customerB = `${runTag}_cust_b`;
  const rider1 = `${runTag}_rider_1`;
  const rider2 = `${runTag}_rider_2`;
  const admin1 = `${runTag}_admin_1`;
  const addrA = `${runTag}_addr_a`;
  const addrB = `${runTag}_addr_b`;
  const orderA = `${runTag}_order_a`;
  const orderB = `${runTag}_order_b`;
  const disp1 = `${runTag}_disp_1`;
  const disp2 = `${runTag}_disp_2`;

  const originalFetch = global.fetch;
  const envBackup = { ...process.env };

  beforeAll(async () => {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO users (id, email, phone, name, role) VALUES
          (${customerA}, ${customerA + '@drinkit.test'}, ${'9300000001_' + runTag}, 'Aarav Customer', 'customer'),
          (${customerB}, ${customerB + '@drinkit.test'}, ${'9300000002_' + runTag}, 'Bhavna Customer', 'customer'),
          (${rider1}, ${rider1 + '@drinkit.test'}, ${'9300000003_' + runTag}, 'Rohan Rider', 'rider'),
          (${rider2}, ${rider2 + '@drinkit.test'}, ${'9300000004_' + runTag}, 'Vikram Rider', 'rider'),
          (${admin1}, ${admin1 + '@drinkit.test'}, ${'9300000005_' + runTag}, 'Admin Ops', 'admin')
      `;

      await tx.$executeRaw`
        INSERT INTO addresses (id, user_id, label, line1, city, pincode, lat, lng, is_default) VALUES
          (${addrA}, ${customerA}, 'Home', '12 Indiranagar', 'Bengaluru', '560038', 12.9784, 77.6408, true),
          (${addrB}, ${customerB}, 'Home', '99 Bandra West', 'Mumbai', '400050', 19.0596, 72.8295, true)
      `;

      await tx.$executeRaw`
        INSERT INTO orders (id, user_id, rider_id, address_id, status, subtotal, delivery_fee, gst_amount, total_amount) VALUES
          (${orderA}, ${customerA}, ${rider1}, ${addrA}, 'confirmed', 1450, 20, 73, 1543),
          (${orderB}, ${customerB}, ${rider2}, ${addrB}, 'confirmed', 2200, 20, 110, 2330)
      `;

      await tx.$executeRaw`
        INSERT INTO dispatch_assignments (id, order_id, rider_id, status, eta_minutes) VALUES
          (${disp1}, ${orderA}, ${rider1}, 'assigned', 11),
          (${disp2}, ${orderB}, ${rider2}, 'assigned', 14)
      `;
    });
  }, 30000);

  afterEach(() => {
    global.fetch = originalFetch;
    process.env = { ...envBackup };
  });

  afterAll(async () => {
    await prisma.$executeRaw`DELETE FROM webhook_events WHERE idempotency_key LIKE ${runTag + '%'}`.catch(() => {});
    await prisma.$executeRaw`DELETE FROM dispatch_assignments WHERE id LIKE ${runTag + '%'}`.catch(() => {});
    await prisma.$executeRaw`DELETE FROM orders WHERE id LIKE ${runTag + '%'}`.catch(() => {});
    await prisma.$executeRaw`DELETE FROM addresses WHERE id LIKE ${runTag + '%'}`.catch(() => {});
    await prisma.$executeRaw`DELETE FROM users WHERE id LIKE ${runTag + '%'}`.catch(() => {});
    await closeRlsPools();
    await prisma.$disconnect();
  }, 30000);

  describe('PostgreSQL Row-Level Security (RLS) Isolation', () => {
    it('rejects unsafe userId or invalid role inputs before setting session variables', () => {
      expect(() =>
        assertValidRlsContext({ userId: "cust'; DROP TABLE orders;--", role: 'customer' })
      ).toThrow();
      expect(() =>
        assertValidRlsContext({ userId: 'valid_user_1', role: 'superadmin' as any })
      ).toThrow();
    });

    it('allows customerA to read own order/address and returns 0 rows for customerB', async () => {
      await withRlsTransaction(
        prisma,
        { userId: customerA, role: 'customer' },
        async (tx) => {
          const ownOrders = await tx.$queryRaw<Array<{ id: string }>>`
            SELECT id FROM orders WHERE id = ${orderA}
          `;
          expect(ownOrders.map((r) => r.id)).toEqual([orderA]);

          const otherOrders = await tx.$queryRaw<Array<{ id: string }>>`
            SELECT id FROM orders WHERE id = ${orderB}
          `;
          expect(otherOrders).toHaveLength(0);

          const ownAddresses = await tx.$queryRaw<Array<{ id: string }>>`
            SELECT id FROM addresses WHERE id = ${addrA}
          `;
          expect(ownAddresses.map((r) => r.id)).toEqual([addrA]);

          const otherAddresses = await tx.$queryRaw<Array<{ id: string }>>`
            SELECT id FROM addresses WHERE id = ${addrB}
          `;
          expect(otherAddresses).toHaveLength(0);
        },
        { asAppUser: true }
      );
    });

    it('restricts rider to assigned orders and dispatches only via pg runWithRlsClient', async () => {
      await runWithRlsClient(
        { userId: rider1, role: 'rider' },
        async (client) => {
          const orders = await client.query<{ id: string }>(
            'SELECT id FROM orders WHERE id LIKE $1 ORDER BY id',
            [`${runTag}%`]
          );
          expect(orders.rows.map((r) => r.id)).toEqual([orderA]);

          const dispatches = await client.query<{ id: string }>(
            'SELECT id FROM dispatch_assignments WHERE id LIKE $1 ORDER BY id',
            [`${runTag}%`]
          );
          expect(dispatches.rows.map((r) => r.id)).toEqual([disp1]);
        },
        { asAppUser: true }
      );
    });

    it('grants admin full visibility across all orders and addresses', async () => {
      await withRlsTransaction(
        prisma,
        { userId: admin1, role: 'admin' },
        async (tx) => {
          const allOrders = await tx.$queryRaw<Array<{ id: string }>>`
            SELECT id FROM orders WHERE id LIKE ${runTag + '%'} ORDER BY id
          `;
          expect(allOrders.map((r) => r.id)).toEqual([orderA, orderB].sort());

          const allAddresses = await tx.$queryRaw<Array<{ id: string }>>`
            SELECT id FROM addresses WHERE id LIKE ${runTag + '%'} ORDER BY id
          `;
          expect(allAddresses.map((r) => r.id)).toEqual([addrA, addrB].sort());
        },
        { asAppUser: true }
      );
    });
  });

  describe('GoHighLevel v2 Dispatch, Idempotency & Webhook Security', () => {
    it('upserts contact, syncs opportunity, and sends WhatsApp message once per (orderId, status)', async () => {
      process.env.GHL_DISPATCH_ENABLED = 'true';
      process.env.GHL_PRIVATE_INTEGRATION_TOKEN = 'pit_test_secret_token';
      process.env.GHL_LOCATION_ID = 'loc_drinkit_blr';
      process.env.GHL_PIPELINE_ID = 'pipe_dispatch_12min';
      process.env.GHL_API_VERSION = '2021-07-28';

      const fetchMock = jest.fn(async (url: string, _init?: RequestInit) => {
        if (url.endsWith('/contacts/upsert')) {
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({ contact: { id: 'ghl_cnt_123' } }),
          } as Response;
        }
        if (url.endsWith('/opportunities/upsert')) {
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({ opportunity: { id: 'ghl_opp_456' } }),
          } as Response;
        }
        if (url.endsWith('/conversations/messages')) {
          return {
            ok: true,
            status: 201,
            text: async () => JSON.stringify({ messageId: 'wa_msg_789' }),
          } as Response;
        }
        throw new Error(`Unexpected fetch URL: ${url}`);
      });

      global.fetch = fetchMock as any;

      // First CONFIRMED dispatch
      await ghlDispatchService.handleOrderDispatchEvent(orderA, 'CONFIRMED');
      // Duplicate CONFIRMED dispatch must NOT send WhatsApp twice
      await ghlDispatchService.handleOrderDispatchEvent(orderA, 'CONFIRMED');
      // Transition to OUT_FOR_DELIVERY sends rider + ETA message
      await ghlDispatchService.handleOrderDispatchEvent(orderA, 'OUT_FOR_DELIVERY');

      const whatsappCalls = fetchMock.mock.calls.filter(([u]) =>
        String(u).endsWith('/conversations/messages')
      );
      expect(whatsappCalls).toHaveLength(2);

      const confirmedBody = JSON.parse(String(whatsappCalls[0][1]?.body));
      expect(confirmedBody.type).toBe('WhatsApp');
      expect(confirmedBody.contactId).toBe('ghl_cnt_123');
      expect(confirmedBody.message).toContain('CONFIRMED');

      const outForDeliveryBody = JSON.parse(String(whatsappCalls[1][1]?.body));
      expect(outForDeliveryBody.type).toBe('WhatsApp');
      expect(outForDeliveryBody.message).toContain('OUT FOR DELIVERY');
      expect(outForDeliveryBody.message).toContain('Rohan Rider');
      expect(outForDeliveryBody.message).toContain('11 mins');

      // Verify ghl_contact_id and ghl_opportunity_id persisted on SQL orders row
      const orderRows = await prisma.$queryRaw<
        Array<{ ghl_contact_id: string | null; ghl_opportunity_id: string | null }>
      >`
        SELECT ghl_contact_id, ghl_opportunity_id FROM orders WHERE id = ${orderA}
      `;
      expect(orderRows[0].ghl_contact_id).toBe('ghl_cnt_123');
      expect(orderRows[0].ghl_opportunity_id).toBe('ghl_opp_456');
    });

    it('rejects unauthorized POST /api/webhooks/ghl requests with 401 and deduplicates valid delivery updates', async () => {
      process.env.GHL_WEBHOOK_SECRET = 'ghl_webhook_super_secret';

      const unauthorizedRes = await request(app)
        .post('/api/webhooks/ghl')
        .set('x-ghl-webhook-secret', 'wrong-secret')
        .send({
          eventId: `${runTag}_evt_unauth`,
          orderId: orderB,
          status: 'OUT_FOR_DELIVERY',
        });

      expect(unauthorizedRes.status).toBe(401);

      const eventId = `${runTag}_evt_delivered`;
      const validRes = await request(app)
        .post('/api/webhooks/ghl')
        .set('x-ghl-webhook-secret', 'ghl_webhook_super_secret')
        .send({
          eventId,
          orderId: orderB,
          eventType: 'order.delivered',
          status: 'DELIVERED',
          timestamp: '2026-12-11T10:00:00Z',
        });

      expect(validRes.status).toBe(200);
      expect(validRes.body.deduplicated).toBe(false);
      expect(validRes.body.status).toBe('DELIVERED');

      const updatedOrders = await prisma.$queryRaw<Array<{ status: string }>>`
        SELECT status FROM orders WHERE id = ${orderB}
      `;
      expect(updatedOrders[0].status).toBe('delivered');

      const updatedDispatch = await prisma.$queryRaw<
        Array<{ status: string; delivered_at: Date | null }>
      >`
        SELECT status, delivered_at FROM dispatch_assignments WHERE order_id = ${orderB}
      `;
      expect(updatedDispatch[0].status).toBe('delivered');
      expect(updatedDispatch[0].delivered_at).not.toBeNull();

      // Re-sending exact same webhook event must deduplicate cleanly
      const duplicateRes = await request(app)
        .post('/api/webhooks/ghl')
        .set('x-ghl-webhook-secret', 'ghl_webhook_super_secret')
        .send({
          eventId,
          orderId: orderB,
          eventType: 'order.delivered',
          status: 'DELIVERED',
        });

      expect(duplicateRes.status).toBe(200);
      expect(duplicateRes.body.deduplicated).toBe(true);
    });
  });

  describe('Email Notification Service (Gmail SMTP, Mock Fallback & Idempotency)', () => {
    it('strips spaces from SMTP_PASS and logs mock email cleanly when EMAIL_ENABLED=false', async () => {
      process.env.EMAIL_ENABLED = 'false';
      process.env.SMTP_USER = 'orders@drinkit.app';
      process.env.SMTP_PASS = 'abcd efgh ijkl mnop';

      const cfg = getMailerConfig();
      expect(cfg.pass).toBe('abcdefghijklmnop');
      expect(cfg.isReady).toBe(false);

      const res = await sendOrderStatusEmail(orderA, 'OUT_FOR_DELIVERY');
      expect(res.sent).toBe(true);
      expect(res.mock).toBe(true);

      // Retry for same (orderId, status) must be deduplicated cleanly
      const dup = await sendOrderStatusEmail(orderA, 'OUT_FOR_DELIVERY');
      expect(dup.sent).toBe(false);
      expect(dup.skippedDuplicate).toBe(true);
    });

    it('sends branded HTML email with GST PDF attachment once per (orderId, status) and survives 535 errors', async () => {
      process.env.EMAIL_ENABLED = 'true';
      process.env.SMTP_HOST = 'smtp.gmail.com';
      process.env.SMTP_PORT = '587';
      process.env.SMTP_USER = 'drinkit.dispatch@gmail.com';
      process.env.SMTP_PASS = 'abcd efgh ijkl mnop';
      process.env.EMAIL_FROM = '"DrinkIt" <drinkit.dispatch@gmail.com>';

      const invoicesDir = path.join(process.cwd(), 'public', 'invoices');
      fs.mkdirSync(invoicesDir, { recursive: true });
      const pdfPath = path.join(invoicesDir, `invoice-${orderA}.pdf`);
      fs.writeFileSync(pdfPath, '%PDF-1.4\n%Mock DrinkIt Invoice\n');

      const sendMailMock = jest.fn().mockResolvedValue({ messageId: 'smtp_msg_1' });
      const createTransportSpy = jest
        .spyOn(nodemailer, 'createTransport')
        .mockReturnValue({ sendMail: sendMailMock } as any);

      try {
        // Note: orderA:CONFIRMED already exists for provider='ghl_outbound', proving email_outbound does NOT collide
        const firstSend = await sendOrderStatusEmail(orderA, 'CONFIRMED');
        expect(firstSend.sent).toBe(true);
        expect(firstSend.mock).toBe(false);
        expect(firstSend.invoicePath).toBe(pdfPath);
        expect(sendMailMock).toHaveBeenCalledTimes(1);

        const mailArg = sendMailMock.mock.calls[0][0];
        expect(mailArg.to).toBe(`${customerA}@drinkit.test`);
        expect(mailArg.html).toContain('Order Confirmed');
        expect(mailArg.attachments).toHaveLength(1);
        expect(mailArg.attachments[0].path).toBe(pdfPath);

        // Second CONFIRMED call must skip duplicate email
        const secondSend = await sendOrderStatusEmail(orderA, 'CONFIRMED');
        expect(secondSend.sent).toBe(false);
        expect(secondSend.skippedDuplicate).toBe(true);
        expect(sendMailMock).toHaveBeenCalledTimes(1);

        // Simulate 535 auth error on DELIVERED -> must catch cleanly without throwing
        sendMailMock.mockRejectedValueOnce(Object.assign(new Error('535-5.7.8 Username and Password not accepted'), { responseCode: 535, code: 'EAUTH' }));
        const authFailRes = await sendOrderStatusEmail(orderA, 'DELIVERED');
        expect(authFailRes.sent).toBe(false);
        expect(authFailRes.reason).toContain('535');
      } finally {
        createTransportSpy.mockRestore();
        if (fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath);
      }
    });
  });
});
