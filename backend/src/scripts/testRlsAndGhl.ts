import 'dotenv/config';
import assert from 'assert';
import http from 'http';
import app from '../app';
import { prisma } from '../config/database';
import { getMailerConfig } from '../config/mailer';
import {
  assertValidRlsContext,
  closeRlsPools,
  runWithRlsClient,
  withRlsTransaction,
} from '../db/rlsContext';
import { ghlDispatchService } from '../services/ghlDispatchService';
import { sendOrderStatusEmail } from '../services/emailNotificationService';

async function postJson(
  url: string,
  headers: Record<string, string>,
  payload: Record<string, any>
): Promise<{ status: number; body: any }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function main(): Promise<void> {
  const runTag = `sec_disp_${Date.now()}`;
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

  const originalFetch = globalThis.fetch;
  const envBackup = { ...process.env };
  let server: http.Server | null = null;

  try {
    console.log('🧪 Seeding RLS & GHL verification fixtures...');
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO users (id, email, phone, name, role) VALUES
          (${customerA}, ${customerA + '@drinkit.test'}, ${'9400000001_' + runTag}, 'Aarav Customer', 'customer'),
          (${customerB}, ${customerB + '@drinkit.test'}, ${'9400000002_' + runTag}, 'Bhavna Customer', 'customer'),
          (${rider1}, ${rider1 + '@drinkit.test'}, ${'9400000003_' + runTag}, 'Rohan Rider', 'rider'),
          (${rider2}, ${rider2 + '@drinkit.test'}, ${'9400000004_' + runTag}, 'Vikram Rider', 'rider'),
          (${admin1}, ${admin1 + '@drinkit.test'}, ${'9400000005_' + runTag}, 'Admin Ops', 'admin')
      `;

      await tx.$executeRaw`
        INSERT INTO addresses (id, user_id, label, line1, city, pincode, lat, lng, is_default) VALUES
          (${addrA}, ${customerA}, 'Home', '12 Indiranagar', 'Bengaluru', '560038', 12.9784, 77.6408, true),
          (${addrB}, ${customerB}, 'Work', '99 Bandra West', 'Mumbai', '400050', 19.0596, 72.8295, true)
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

    // 1. Validate RLS input guards
    assert.throws(() => assertValidRlsContext({ userId: "bad'; DROP TABLE orders;--", role: 'customer' }));
    assert.throws(() => assertValidRlsContext({ userId: 'valid_1', role: 'superadmin' as any }));
    console.log('✅ PASS: RlsContext validation rejects unsafe userId and invalid role');

    // 2. Verify Customer A isolation
    await withRlsTransaction(
      prisma,
      { userId: customerA, role: 'customer' },
      async (tx) => {
        const ownOrders = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM orders WHERE id = ${orderA}
        `;
        assert.deepStrictEqual(ownOrders.map((r) => r.id), [orderA]);

        const crossOrders = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM orders WHERE id = ${orderB}
        `;
        assert.strictEqual(crossOrders.length, 0, 'Customer A must see 0 rows for Customer B order');

        const ownAddrs = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM addresses WHERE id = ${addrA}
        `;
        assert.deepStrictEqual(ownAddrs.map((r) => r.id), [addrA]);

        const crossAddrs = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM addresses WHERE id = ${addrB}
        `;
        assert.strictEqual(crossAddrs.length, 0, 'Customer A must see 0 rows for Customer B address');
      },
      { asAppUser: true }
    );
    console.log('✅ PASS: Customer isolation verified (Customer A blocked from Customer B orders & addresses)');

    // 3. Verify Rider scope via pg runWithRlsClient
    await runWithRlsClient(
      { userId: rider1, role: 'rider' },
      async (client) => {
        const riderOrders = await client.query<{ id: string }>(
          'SELECT id FROM orders WHERE id LIKE $1 ORDER BY id',
          [`${runTag}%`]
        );
        assert.deepStrictEqual(riderOrders.rows.map((r) => r.id), [orderA]);

        const riderDispatches = await client.query<{ id: string }>(
          'SELECT id FROM dispatch_assignments WHERE id LIKE $1 ORDER BY id',
          [`${runTag}%`]
        );
        assert.deepStrictEqual(riderDispatches.rows.map((r) => r.id), [disp1]);
      },
      { asAppUser: true }
    );
    console.log('✅ PASS: Rider scope verified (only assigned order & dispatch visible)');

    // 4. Verify Admin full access
    await withRlsTransaction(
      prisma,
      { userId: admin1, role: 'admin' },
      async (tx) => {
        const allOrders = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM orders WHERE id LIKE ${runTag + '%'} ORDER BY id
        `;
        assert.deepStrictEqual(allOrders.map((r) => r.id), [orderA, orderB].sort());
      },
      { asAppUser: true }
    );
    console.log('✅ PASS: Admin full access verified');

    // 5. Start ephemeral Express server for real HTTP webhook testing before mocking fetch
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => resolve());
    });
    const addrInfo = server!.address() as { port: number };
    const webhookUrl = `http://127.0.0.1:${addrInfo.port}/api/webhooks/ghl`;

    // Verify 401 on invalid webhook secret and 200 on valid secret + deduplication
    process.env.GHL_WEBHOOK_SECRET = 'ghl_script_secret';

    const unauth = await postJson(
      webhookUrl,
      { 'x-ghl-webhook-secret': 'invalid-secret' },
      { eventId: `${runTag}_unauth`, orderId: orderB, status: 'OUT_FOR_DELIVERY' }
    );
    assert.strictEqual(unauth.status, 401, 'Invalid webhook secret must return 401');

    const eventId = `${runTag}_evt_delivered`;
    const valid = await postJson(
      webhookUrl,
      { 'x-ghl-webhook-secret': 'ghl_script_secret' },
      {
        eventId,
        orderId: orderB,
        eventType: 'order.delivered',
        status: 'DELIVERED',
        timestamp: '2026-12-11T11:00:00Z',
      }
    );
    assert.strictEqual(valid.status, 200, 'Valid webhook must return 200');
    assert.strictEqual(valid.body.deduplicated, false);
    assert.strictEqual(valid.body.status, 'DELIVERED');

    const orderBRows = await prisma.$queryRaw<Array<{ status: string }>>`
      SELECT status FROM orders WHERE id = ${orderB}
    `;
    assert.strictEqual(orderBRows[0].status, 'delivered');

    const dup = await postJson(
      webhookUrl,
      { 'x-ghl-webhook-secret': 'ghl_script_secret' },
      { eventId, orderId: orderB, eventType: 'order.delivered', status: 'DELIVERED' }
    );
    assert.strictEqual(dup.status, 200);
    assert.strictEqual(dup.body.deduplicated, true, 'Duplicate webhook must be deduplicated');
    console.log('✅ PASS: Webhook 401 rejection, 200 DB status update, and deduplication verified');

    // 6. Verify GHL v2 outbound dispatch & idempotency via mocked fetch
    process.env.GHL_DISPATCH_ENABLED = 'true';
    process.env.GHL_PRIVATE_INTEGRATION_TOKEN = 'pit_script_token';
    process.env.GHL_LOCATION_ID = 'loc_drinkit_test';
    process.env.GHL_PIPELINE_ID = 'pipe_drinkit_test';
    process.env.GHL_API_VERSION = '2021-07-28';

    const recordedCalls: Array<{ url: string; body: any }> = [];
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      const parsedBody = init?.body ? JSON.parse(String(init.body)) : {};
      recordedCalls.push({ url, body: parsedBody });

      if (url.endsWith('/contacts/upsert')) {
        return new Response(JSON.stringify({ contact: { id: 'ghl_cnt_script' } }), { status: 200 });
      }
      if (url.endsWith('/opportunities/upsert')) {
        return new Response(JSON.stringify({ opportunity: { id: 'ghl_opp_script' } }), { status: 200 });
      }
      if (url.endsWith('/conversations/messages')) {
        return new Response(JSON.stringify({ messageId: 'wa_script_1' }), { status: 201 });
      }
      throw new Error(`Unexpected GHL URL: ${url}`);
    }) as typeof fetch;

    await ghlDispatchService.handleOrderDispatchEvent(orderA, 'CONFIRMED');
    await ghlDispatchService.handleOrderDispatchEvent(orderA, 'CONFIRMED'); // duplicate retry
    await ghlDispatchService.handleOrderDispatchEvent(orderA, 'OUT_FOR_DELIVERY');

    const whatsappDispatches = recordedCalls.filter((c) => c.url.endsWith('/conversations/messages'));
    assert.strictEqual(whatsappDispatches.length, 2, 'Duplicate CONFIRMED retry must send WhatsApp only once');
    assert.strictEqual(whatsappDispatches[0].body.type, 'WhatsApp');
    assert.ok(whatsappDispatches[0].body.message.includes('CONFIRMED'));
    assert.ok(whatsappDispatches[1].body.message.includes('OUT FOR DELIVERY'));
    assert.ok(whatsappDispatches[1].body.message.includes('Rohan Rider'));

    const orderARows = await prisma.$queryRaw<
      Array<{ ghl_contact_id: string | null; ghl_opportunity_id: string | null }>
    >`
      SELECT ghl_contact_id, ghl_opportunity_id FROM orders WHERE id = ${orderA}
    `;
    assert.strictEqual(orderARows[0].ghl_contact_id, 'ghl_cnt_script');
    assert.strictEqual(orderARows[0].ghl_opportunity_id, 'ghl_opp_script');
    console.log('✅ PASS: GHL v2 dispatch, opportunity sync, and WhatsApp idempotency verified');

    // 7. Verify Email config sanitization, mock fallback, and outbound idempotency (independent of ghl_outbound)
    process.env.EMAIL_ENABLED = 'false';
    process.env.SMTP_USER = 'orders@drinkit.app';
    process.env.SMTP_PASS = 'aaaa bbbb cccc dddd';
    assert.strictEqual(getMailerConfig().pass, 'aaaabbbbccccdddd');

    const firstEmail = await sendOrderStatusEmail(orderA, 'CONFIRMED');
    assert.strictEqual(firstEmail.sent, true);
    assert.strictEqual(firstEmail.mock, true);

    const dupEmail = await sendOrderStatusEmail(orderA, 'CONFIRMED');
    assert.strictEqual(dupEmail.sent, false);
    assert.strictEqual(dupEmail.skippedDuplicate, true);
    console.log('✅ PASS: Email mock fallback, SMTP_PASS sanitization, and email_outbound idempotency verified');

    console.log('\n🎉 All RLS & GHL security/dispatch tests passed cleanly!');
  } finally {
    globalThis.fetch = originalFetch;
    process.env = envBackup;

    if (server) {
      await new Promise<void>((resolve) => server!.close(() => resolve()));
    }

    await prisma.$executeRaw`DELETE FROM webhook_events WHERE idempotency_key LIKE ${runTag + '%'}`.catch(() => {});
    await prisma.$executeRaw`DELETE FROM dispatch_assignments WHERE id LIKE ${runTag + '%'}`.catch(() => {});
    await prisma.$executeRaw`DELETE FROM orders WHERE id LIKE ${runTag + '%'}`.catch(() => {});
    await prisma.$executeRaw`DELETE FROM addresses WHERE id LIKE ${runTag + '%'}`.catch(() => {});
    await prisma.$executeRaw`DELETE FROM users WHERE id LIKE ${runTag + '%'}`.catch(() => {});
    await closeRlsPools();
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('❌ Security & dispatch test failed:', err);
    process.exitCode = 1;
  });
}
