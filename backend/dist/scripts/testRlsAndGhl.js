"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const assert_1 = __importDefault(require("assert"));
const app_1 = __importDefault(require("../app"));
const database_1 = require("../config/database");
const mailer_1 = require("../config/mailer");
const rlsContext_1 = require("../db/rlsContext");
const ghlDispatchService_1 = require("../services/ghlDispatchService");
const emailNotificationService_1 = require("../services/emailNotificationService");
async function postJson(url, headers, payload) {
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
}
async function main() {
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
    let server = null;
    try {
        console.log('🧪 Seeding RLS & GHL verification fixtures...');
        await database_1.prisma.$transaction(async (tx) => {
            await tx.$executeRaw `
        INSERT INTO users (id, email, phone, name, role) VALUES
          (${customerA}, ${customerA + '@drinkit.test'}, ${'9400000001_' + runTag}, 'Aarav Customer', 'customer'),
          (${customerB}, ${customerB + '@drinkit.test'}, ${'9400000002_' + runTag}, 'Bhavna Customer', 'customer'),
          (${rider1}, ${rider1 + '@drinkit.test'}, ${'9400000003_' + runTag}, 'Rohan Rider', 'rider'),
          (${rider2}, ${rider2 + '@drinkit.test'}, ${'9400000004_' + runTag}, 'Vikram Rider', 'rider'),
          (${admin1}, ${admin1 + '@drinkit.test'}, ${'9400000005_' + runTag}, 'Admin Ops', 'admin')
      `;
            await tx.$executeRaw `
        INSERT INTO addresses (id, user_id, label, line1, city, pincode, lat, lng, is_default) VALUES
          (${addrA}, ${customerA}, 'Home', '12 Indiranagar', 'Bengaluru', '560038', 12.9784, 77.6408, true),
          (${addrB}, ${customerB}, 'Work', '99 Bandra West', 'Mumbai', '400050', 19.0596, 72.8295, true)
      `;
            await tx.$executeRaw `
        INSERT INTO orders (id, user_id, rider_id, address_id, status, subtotal, delivery_fee, gst_amount, total_amount) VALUES
          (${orderA}, ${customerA}, ${rider1}, ${addrA}, 'confirmed', 1450, 20, 73, 1543),
          (${orderB}, ${customerB}, ${rider2}, ${addrB}, 'confirmed', 2200, 20, 110, 2330)
      `;
            await tx.$executeRaw `
        INSERT INTO dispatch_assignments (id, order_id, rider_id, status, eta_minutes) VALUES
          (${disp1}, ${orderA}, ${rider1}, 'assigned', 11),
          (${disp2}, ${orderB}, ${rider2}, 'assigned', 14)
      `;
        });
        // 1. Validate RLS input guards
        assert_1.default.throws(() => (0, rlsContext_1.assertValidRlsContext)({ userId: "bad'; DROP TABLE orders;--", role: 'customer' }));
        assert_1.default.throws(() => (0, rlsContext_1.assertValidRlsContext)({ userId: 'valid_1', role: 'superadmin' }));
        console.log('✅ PASS: RlsContext validation rejects unsafe userId and invalid role');
        // 2. Verify Customer A isolation
        await (0, rlsContext_1.withRlsTransaction)(database_1.prisma, { userId: customerA, role: 'customer' }, async (tx) => {
            const ownOrders = await tx.$queryRaw `
          SELECT id FROM orders WHERE id = ${orderA}
        `;
            assert_1.default.deepStrictEqual(ownOrders.map((r) => r.id), [orderA]);
            const crossOrders = await tx.$queryRaw `
          SELECT id FROM orders WHERE id = ${orderB}
        `;
            assert_1.default.strictEqual(crossOrders.length, 0, 'Customer A must see 0 rows for Customer B order');
            const ownAddrs = await tx.$queryRaw `
          SELECT id FROM addresses WHERE id = ${addrA}
        `;
            assert_1.default.deepStrictEqual(ownAddrs.map((r) => r.id), [addrA]);
            const crossAddrs = await tx.$queryRaw `
          SELECT id FROM addresses WHERE id = ${addrB}
        `;
            assert_1.default.strictEqual(crossAddrs.length, 0, 'Customer A must see 0 rows for Customer B address');
        }, { asAppUser: true });
        console.log('✅ PASS: Customer isolation verified (Customer A blocked from Customer B orders & addresses)');
        // 3. Verify Rider scope via pg runWithRlsClient
        await (0, rlsContext_1.runWithRlsClient)({ userId: rider1, role: 'rider' }, async (client) => {
            const riderOrders = await client.query('SELECT id FROM orders WHERE id LIKE $1 ORDER BY id', [`${runTag}%`]);
            assert_1.default.deepStrictEqual(riderOrders.rows.map((r) => r.id), [orderA]);
            const riderDispatches = await client.query('SELECT id FROM dispatch_assignments WHERE id LIKE $1 ORDER BY id', [`${runTag}%`]);
            assert_1.default.deepStrictEqual(riderDispatches.rows.map((r) => r.id), [disp1]);
        }, { asAppUser: true });
        console.log('✅ PASS: Rider scope verified (only assigned order & dispatch visible)');
        // 4. Verify Admin full access
        await (0, rlsContext_1.withRlsTransaction)(database_1.prisma, { userId: admin1, role: 'admin' }, async (tx) => {
            const allOrders = await tx.$queryRaw `
          SELECT id FROM orders WHERE id LIKE ${runTag + '%'} ORDER BY id
        `;
            assert_1.default.deepStrictEqual(allOrders.map((r) => r.id), [orderA, orderB].sort());
        }, { asAppUser: true });
        console.log('✅ PASS: Admin full access verified');
        // 5. Start ephemeral Express server for real HTTP webhook testing before mocking fetch
        await new Promise((resolve) => {
            server = app_1.default.listen(0, '127.0.0.1', () => resolve());
        });
        const addrInfo = server.address();
        const webhookUrl = `http://127.0.0.1:${addrInfo.port}/api/webhooks/ghl`;
        // Verify 401 on invalid webhook secret and 200 on valid secret + deduplication
        process.env.GHL_WEBHOOK_SECRET = 'ghl_script_secret';
        const unauth = await postJson(webhookUrl, { 'x-ghl-webhook-secret': 'invalid-secret' }, { eventId: `${runTag}_unauth`, orderId: orderB, status: 'OUT_FOR_DELIVERY' });
        assert_1.default.strictEqual(unauth.status, 401, 'Invalid webhook secret must return 401');
        const eventId = `${runTag}_evt_delivered`;
        const valid = await postJson(webhookUrl, { 'x-ghl-webhook-secret': 'ghl_script_secret' }, {
            eventId,
            orderId: orderB,
            eventType: 'order.delivered',
            status: 'DELIVERED',
            timestamp: '2026-12-11T11:00:00Z',
        });
        assert_1.default.strictEqual(valid.status, 200, 'Valid webhook must return 200');
        assert_1.default.strictEqual(valid.body.deduplicated, false);
        assert_1.default.strictEqual(valid.body.status, 'DELIVERED');
        const orderBRows = await database_1.prisma.$queryRaw `
      SELECT status FROM orders WHERE id = ${orderB}
    `;
        assert_1.default.strictEqual(orderBRows[0].status, 'delivered');
        const dup = await postJson(webhookUrl, { 'x-ghl-webhook-secret': 'ghl_script_secret' }, { eventId, orderId: orderB, eventType: 'order.delivered', status: 'DELIVERED' });
        assert_1.default.strictEqual(dup.status, 200);
        assert_1.default.strictEqual(dup.body.deduplicated, true, 'Duplicate webhook must be deduplicated');
        console.log('✅ PASS: Webhook 401 rejection, 200 DB status update, and deduplication verified');
        // 6. Verify GHL v2 outbound dispatch & idempotency via mocked fetch
        process.env.GHL_DISPATCH_ENABLED = 'true';
        process.env.GHL_PRIVATE_INTEGRATION_TOKEN = 'pit_script_token';
        process.env.GHL_LOCATION_ID = 'loc_drinkit_test';
        process.env.GHL_PIPELINE_ID = 'pipe_drinkit_test';
        process.env.GHL_API_VERSION = '2021-07-28';
        const recordedCalls = [];
        globalThis.fetch = (async (input, init) => {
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
        });
        await ghlDispatchService_1.ghlDispatchService.handleOrderDispatchEvent(orderA, 'CONFIRMED');
        await ghlDispatchService_1.ghlDispatchService.handleOrderDispatchEvent(orderA, 'CONFIRMED'); // duplicate retry
        await ghlDispatchService_1.ghlDispatchService.handleOrderDispatchEvent(orderA, 'OUT_FOR_DELIVERY');
        const whatsappDispatches = recordedCalls.filter((c) => c.url.endsWith('/conversations/messages'));
        assert_1.default.strictEqual(whatsappDispatches.length, 2, 'Duplicate CONFIRMED retry must send WhatsApp only once');
        assert_1.default.strictEqual(whatsappDispatches[0].body.type, 'WhatsApp');
        assert_1.default.ok(whatsappDispatches[0].body.message.includes('CONFIRMED'));
        assert_1.default.ok(whatsappDispatches[1].body.message.includes('OUT FOR DELIVERY'));
        assert_1.default.ok(whatsappDispatches[1].body.message.includes('Rohan Rider'));
        const orderARows = await database_1.prisma.$queryRaw `
      SELECT ghl_contact_id, ghl_opportunity_id FROM orders WHERE id = ${orderA}
    `;
        assert_1.default.strictEqual(orderARows[0].ghl_contact_id, 'ghl_cnt_script');
        assert_1.default.strictEqual(orderARows[0].ghl_opportunity_id, 'ghl_opp_script');
        console.log('✅ PASS: GHL v2 dispatch, opportunity sync, and WhatsApp idempotency verified');
        // 7. Verify Email config sanitization, mock fallback, and outbound idempotency (independent of ghl_outbound)
        process.env.EMAIL_ENABLED = 'false';
        process.env.SMTP_USER = 'orders@drinkit.app';
        process.env.SMTP_PASS = 'aaaa bbbb cccc dddd';
        assert_1.default.strictEqual((0, mailer_1.getMailerConfig)().pass, 'aaaabbbbccccdddd');
        const firstEmail = await (0, emailNotificationService_1.sendOrderStatusEmail)(orderA, 'CONFIRMED');
        assert_1.default.strictEqual(firstEmail.sent, true);
        assert_1.default.strictEqual(firstEmail.mock, true);
        const dupEmail = await (0, emailNotificationService_1.sendOrderStatusEmail)(orderA, 'CONFIRMED');
        assert_1.default.strictEqual(dupEmail.sent, false);
        assert_1.default.strictEqual(dupEmail.skippedDuplicate, true);
        console.log('✅ PASS: Email mock fallback, SMTP_PASS sanitization, and email_outbound idempotency verified');
        console.log('\n🎉 All RLS & GHL security/dispatch tests passed cleanly!');
    }
    finally {
        globalThis.fetch = originalFetch;
        process.env = envBackup;
        if (server) {
            await new Promise((resolve) => server.close(() => resolve()));
        }
        await database_1.prisma.$executeRaw `DELETE FROM webhook_events WHERE idempotency_key LIKE ${runTag + '%'}`.catch(() => { });
        await database_1.prisma.$executeRaw `DELETE FROM dispatch_assignments WHERE id LIKE ${runTag + '%'}`.catch(() => { });
        await database_1.prisma.$executeRaw `DELETE FROM orders WHERE id LIKE ${runTag + '%'}`.catch(() => { });
        await database_1.prisma.$executeRaw `DELETE FROM addresses WHERE id LIKE ${runTag + '%'}`.catch(() => { });
        await database_1.prisma.$executeRaw `DELETE FROM users WHERE id LIKE ${runTag + '%'}`.catch(() => { });
        await (0, rlsContext_1.closeRlsPools)();
        await database_1.prisma.$disconnect();
    }
}
if (require.main === module) {
    main().catch((err) => {
        console.error('❌ Security & dispatch test failed:', err);
        process.exitCode = 1;
    });
}
