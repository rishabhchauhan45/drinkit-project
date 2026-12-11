"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const assert_1 = __importDefault(require("assert"));
const database_1 = require("../config/database");
const rlsContext_1 = require("../db/rlsContext");
async function verifyRls() {
    const runTag = `rls_verify_${Date.now()}`;
    const customerA = `${runTag}_cust_a`;
    const customerB = `${runTag}_cust_b`;
    const rider = `${runTag}_rider_1`;
    const rider2 = `${runTag}_rider_2`;
    const admin = `${runTag}_admin_1`;
    const addrA = `${runTag}_addr_a`;
    const addrB = `${runTag}_addr_b`;
    const kycA = `${runTag}_kyc_a`;
    const kycB = `${runTag}_kyc_b`;
    const orderA = `${runTag}_order_a`;
    const orderB = `${runTag}_order_b`;
    const itemA = `${runTag}_item_a`;
    const itemB = `${runTag}_item_b`;
    const disp1 = `${runTag}_disp_1`;
    const disp2 = `${runTag}_disp_2`;
    try {
        // 1. Seed fixture rows as owner role
        await database_1.prisma.$transaction(async (tx) => {
            await tx.$executeRaw `
        INSERT INTO users (id, email, phone, name, role) VALUES
          (${customerA}, ${customerA + '@test.local'}, ${'9200000001_' + runTag}, 'Customer A', 'customer'),
          (${customerB}, ${customerB + '@test.local'}, ${'9200000002_' + runTag}, 'Customer B', 'customer'),
          (${rider}, ${rider + '@test.local'}, ${'9200000003_' + runTag}, 'Rider 1', 'rider'),
          (${rider2}, ${rider2 + '@test.local'}, ${'9200000004_' + runTag}, 'Rider 2', 'rider'),
          (${admin}, ${admin + '@test.local'}, ${'9200000005_' + runTag}, 'Admin 1', 'admin')
      `;
            await tx.$executeRaw `
        INSERT INTO addresses (id, user_id, label, line1, city, pincode, lat, lng, is_default) VALUES
          (${addrA}, ${customerA}, 'Home', '101 MG Road', 'Bengaluru', '560001', 12.9716, 77.5946, true),
          (${addrB}, ${customerB}, 'Work', '202 Cyber Hub', 'Gurugram', '122002', 28.4950, 77.0895, true)
      `;
            await tx.$executeRaw `
        INSERT INTO age_verifications (id, user_id, status, verified_at, provider_ref) VALUES
          (${kycA}, ${customerA}, 'verified', NOW(), 'ref_a'),
          (${kycB}, ${customerB}, 'verified', NOW(), 'ref_b')
      `;
            await tx.$executeRaw `
        INSERT INTO orders (id, user_id, rider_id, address_id, status, subtotal, delivery_fee, gst_amount, total_amount) VALUES
          (${orderA}, ${customerA}, ${rider}, ${addrA}, 'confirmed', 1000, 20, 50, 1070),
          (${orderB}, ${customerB}, ${rider2}, ${addrB}, 'confirmed', 2000, 20, 100, 2120)
      `;
            await tx.$executeRaw `
        INSERT INTO order_items (id, order_id, product_id, quantity, unit_price) VALUES
          (${itemA}, ${orderA}, 'prod_1', 1, 1000),
          (${itemB}, ${orderB}, 'prod_2', 1, 2000)
      `;
            await tx.$executeRaw `
        INSERT INTO dispatch_assignments (id, order_id, rider_id, status, eta_minutes) VALUES
          (${disp1}, ${orderA}, ${rider}, 'assigned', 12),
          (${disp2}, ${orderB}, ${rider2}, 'assigned', 15)
      `;
        });
        // 2. Verify Customer A isolation via Prisma `withRlsTransaction`
        await (0, rlsContext_1.withRlsTransaction)(database_1.prisma, { userId: customerA, role: 'customer' }, async (tx) => {
            const orders = await tx.$queryRaw `
          SELECT id FROM orders WHERE id LIKE ${runTag + '%'} ORDER BY id
        `;
            assert_1.default.deepStrictEqual(orders.map((r) => r.id), [orderA], 'Customer A can only read own orderA');
            const custBOrder = await tx.$queryRaw `
          SELECT id FROM orders WHERE id = ${orderB}
        `;
            assert_1.default.strictEqual(custBOrder.length, 0, 'Customer A must get 0 rows for Customer B order');
            const addresses = await tx.$queryRaw `
          SELECT id FROM addresses WHERE id LIKE ${runTag + '%'} ORDER BY id
        `;
            assert_1.default.deepStrictEqual(addresses.map((r) => r.id), [addrA], 'Customer A can only read own addrA');
        }, { asAppUser: true });
        console.log('✅ PASS: Customer A isolation verified via withRlsTransaction');
        // 3. Verify Rider isolation via direct `pg` `runWithRlsClient`
        await (0, rlsContext_1.runWithRlsClient)({ userId: rider, role: 'rider' }, async (client) => {
            const resOrders = await client.query('SELECT id FROM orders WHERE id LIKE $1 ORDER BY id', [`${runTag}%`]);
            assert_1.default.deepStrictEqual(resOrders.rows.map((r) => r.id), [orderA], 'Rider must only see assigned orderA');
            const resDispatch = await client.query('SELECT id FROM dispatch_assignments WHERE id LIKE $1 ORDER BY id', [`${runTag}%`]);
            assert_1.default.deepStrictEqual(resDispatch.rows.map((r) => r.id), [disp1], 'Rider must only see own dispatch');
            const resAddr = await client.query('SELECT id FROM addresses WHERE id LIKE $1', [`${runTag}%`]);
            assert_1.default.strictEqual(resAddr.rows.length, 0, 'Rider must see 0 customer addresses');
        }, { asAppUser: true });
        console.log('✅ PASS: Rider isolation verified via pg runWithRlsClient');
        // 4. Verify Admin full access
        await (0, rlsContext_1.withRlsTransaction)(database_1.prisma, { userId: admin, role: 'admin' }, async (tx) => {
            const orders = await tx.$queryRaw `
          SELECT id FROM orders WHERE id LIKE ${runTag + '%'} ORDER BY id
        `;
            assert_1.default.deepStrictEqual(orders.map((r) => r.id), [orderA, orderB].sort(), 'Admin must see both Customer A and Customer B orders');
            const addresses = await tx.$queryRaw `
          SELECT id FROM addresses WHERE id LIKE ${runTag + '%'} ORDER BY id
        `;
            assert_1.default.deepStrictEqual(addresses.map((r) => r.id), [addrA, addrB].sort(), 'Admin must see all addresses');
        }, { asAppUser: true });
        console.log('✅ PASS: Admin full access verified');
    }
    finally {
        // 5. Cleanup synthetic fixture rows cleanly
        await database_1.prisma.$executeRaw `DELETE FROM dispatch_assignments WHERE id LIKE ${runTag + '%'}`.catch(() => { });
        await database_1.prisma.$executeRaw `DELETE FROM order_items WHERE id LIKE ${runTag + '%'}`.catch(() => { });
        await database_1.prisma.$executeRaw `DELETE FROM orders WHERE id LIKE ${runTag + '%'}`.catch(() => { });
        await database_1.prisma.$executeRaw `DELETE FROM age_verifications WHERE id LIKE ${runTag + '%'}`.catch(() => { });
        await database_1.prisma.$executeRaw `DELETE FROM addresses WHERE id LIKE ${runTag + '%'}`.catch(() => { });
        await database_1.prisma.$executeRaw `DELETE FROM users WHERE id LIKE ${runTag + '%'}`.catch(() => { });
        await (0, rlsContext_1.closeRlsPools)();
    }
}
if (require.main === module) {
    verifyRls()
        .catch((err) => {
        console.error('❌ RLS Verification failed:', err);
        process.exitCode = 1;
    })
        .finally(async () => {
        await database_1.prisma.$disconnect();
    });
}
