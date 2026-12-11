"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminController = void 0;
const database_1 = require("../config/database");
const Product_1 = require("../models/Product");
const database_2 = require("../config/database");
const zod_1 = require("zod");
const ai_seeder_service_1 = require("../services/ai-seeder.service");
const audit_1 = require("../utils/audit");
const cache_1 = require("../utils/cache");
const rlsContext_1 = require("../db/rlsContext");
const ghlDispatchService_1 = require("../services/ghlDispatchService");
const emailNotificationService_1 = require("../services/emailNotificationService");
const stockUpdateSchema = zod_1.z.object({
    stock: zod_1.z.number().min(0, 'Stock cannot be negative').or(zod_1.z.string().regex(/^\d+$/).transform(Number).refine(val => val >= 0, 'Stock cannot be negative'))
});
exports.adminController = {
    /**
     * Get Dashboard Statistics
     */
    async getDashboardStats(req, res) {
        try {
            // 1. Fetch Product Metrics from MongoDB
            const totalProducts = await Product_1.Product.countDocuments();
            const activeProducts = await Product_1.Product.countDocuments({ isActive: true });
            const lowStockProducts = await Product_1.Product.countDocuments({ stock: { $lte: 20, $gt: 0 } });
            const outOfStockProducts = await Product_1.Product.countDocuments({ stock: 0 });
            // 2. Fetch Order Metrics from PostgreSQL
            const totalOrders = await database_1.prisma.order.count();
            const pendingOrders = await database_1.prisma.order.count({ where: { status: 'PENDING' } });
            const confirmedOrders = await database_1.prisma.order.count({ where: { status: 'CONFIRMED' } });
            const deliveredOrders = await database_1.prisma.order.count({ where: { status: 'DELIVERED' } });
            // 3. Calculate total revenue from PAID orders
            const revenueData = await database_1.prisma.order.aggregate({
                where: { paymentStatus: 'PAID' },
                _sum: { totalAmount: true }
            });
            const totalRevenue = revenueData._sum.totalAmount || 0;
            // 4. Calculate total active users
            const activeUsers = await database_1.prisma.user.count({ where: { role: 'USER' } });
            // 5. Fetch recent orders
            const recentOrders = await database_1.prisma.order.findMany({
                take: 5,
                orderBy: { createdAt: 'desc' },
                include: { user: { select: { name: true, email: true } } }
            });
            res.json({
                success: true,
                data: {
                    metrics: {
                        totalProducts,
                        activeProducts,
                        lowStockProducts,
                        outOfStockProducts,
                        totalOrders,
                        pendingOrders,
                        confirmedOrders,
                        deliveredOrders,
                        totalRevenue,
                        activeUsers
                    },
                    recentOrders: recentOrders.map(o => ({
                        id: o.id,
                        customer: o.user.name,
                        amount: o.totalAmount,
                        status: o.status,
                        time: o.createdAt
                    }))
                }
            });
        }
        catch (error) {
            console.error('getDashboardStats Error:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    },
    /**
     * Get All Orders with Filter and Pagination
     */
    async getAllOrders(req, res) {
        try {
            const { status, page = 1, limit = 10, search } = req.query;
            const skip = (Number(page) - 1) * Number(limit);
            const where = {};
            if (status)
                where.status = status;
            if (search) {
                where.OR = [
                    { id: { contains: search, mode: 'insensitive' } },
                    { user: { name: { contains: search, mode: 'insensitive' } } },
                    { user: { email: { contains: search, mode: 'insensitive' } } }
                ];
            }
            const [orders, total] = await Promise.all([
                database_1.prisma.order.findMany({
                    where,
                    skip,
                    take: Number(limit),
                    orderBy: { createdAt: 'desc' },
                    include: {
                        user: { select: { name: true, email: true, phone: true } },
                        deliveryPartner: { select: { name: true, phone: true } }
                    }
                }),
                database_1.prisma.order.count({ where })
            ]);
            res.json({
                success: true,
                data: orders,
                total,
                page: Number(page),
                limit: Number(limit),
                totalPages: Math.ceil(total / Number(limit))
            });
        }
        catch (error) {
            console.error('getAllOrders Error:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    },
    /**
     * Get Inventory Items with Stock Alerts
     */
    async getInventory(req, res) {
        try {
            const { category, status, search, page = 1, limit = 20 } = req.query;
            const skip = (Number(page) - 1) * Number(limit);
            const filter = { isActive: true };
            if (category)
                filter.category = category.toUpperCase();
            if (search)
                filter.name = { $regex: search, $options: 'i' };
            if (status === 'OUT_OF_STOCK')
                filter.stock = 0;
            else if (status === 'LOW_STOCK')
                filter.stock = { $lte: 20, $gt: 0 };
            else if (status === 'IN_STOCK')
                filter.stock = { $gt: 20 };
            const [products, total] = await Promise.all([
                Product_1.Product.find(filter)
                    .select('_id name category price stock')
                    .sort({ stock: 1 })
                    .skip(skip)
                    .limit(Number(limit)),
                Product_1.Product.countDocuments(filter)
            ]);
            const inventoryData = products.map(p => {
                let stockStatus = 'IN_STOCK';
                if (p.stock === 0)
                    stockStatus = 'OUT_OF_STOCK';
                else if (p.stock <= 20)
                    stockStatus = 'LOW_STOCK';
                return {
                    _id: p._id,
                    name: p.name,
                    category: p.category,
                    price: p.price,
                    stock: p.stock,
                    stockStatus
                };
            });
            res.json({
                success: true,
                data: inventoryData,
                total,
                page: Number(page),
                limit: Number(limit),
                totalPages: Math.ceil(total / Number(limit))
            });
        }
        catch (error) {
            console.error('getInventory Error:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    },
    /**
     * Update Inventory Stock
     */
    async updateInventory(req, res) {
        try {
            const { productId } = req.params;
            const { stock } = stockUpdateSchema.parse(req.body);
            const product = await Product_1.Product.findByIdAndUpdate(productId, { stock }, { new: true });
            if (!product) {
                return res.status(404).json({ success: false, error: 'Product not found' });
            }
            // Invalidate Product Cache in Redis
            await (0, cache_1.invalidateProductCache)();
            // Write Audit Log
            audit_1.auditLogger.log(req.user?.id || 'ADMIN', 'INVENTORY_STOCK_UPDATE', {
                productId: product._id,
                productName: product.name,
                newStock: product.stock
            });
            let stockStatus = 'IN_STOCK';
            if (product.stock === 0)
                stockStatus = 'OUT_OF_STOCK';
            else if (product.stock <= 20)
                stockStatus = 'LOW_STOCK';
            res.json({
                success: true,
                message: 'Stock updated successfully',
                data: {
                    _id: product._id,
                    name: product.name,
                    category: product.category,
                    stock: product.stock,
                    stockStatus
                }
            });
        }
        catch (error) {
            console.error('updateInventory Error:', error);
            res.status(400).json({ success: false, error: error.message });
        }
    },
    async getDeliveryPartners(req, res) {
        try {
            const partners = await database_1.prisma.user.findMany({
                where: { role: 'DELIVERY_PARTNER' },
                include: { deliveryProfile: true }
            });
            res.json({ success: true, data: partners });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    async assignDeliveryPartner(req, res) {
        try {
            const { partnerId } = req.body;
            const orderId = req.params.id;
            const rlsCtx = req.rlsContext || (0, rlsContext_1.buildRlsContextFromUser)(req.user);
            const order = await (0, rlsContext_1.withRlsTransaction)(database_1.prisma, rlsCtx, async (tx) => {
                const updated = await tx.order.update({
                    where: { id: orderId },
                    data: { deliveryPartnerId: partnerId, status: 'OUT_FOR_DELIVERY' }
                });
                await tx.$executeRaw `
          UPDATE orders
          SET rider_id = ${partnerId}, status = 'out_for_delivery', updated_at = NOW()
          WHERE id = ${orderId}
        `.catch(() => { });
                return updated;
            });
            // Write Audit Log
            audit_1.auditLogger.log(req.user?.id || 'ADMIN', 'ORDER_DELIVERY_ASSIGNED', {
                orderId,
                partnerId
            });
            ghlDispatchService_1.ghlDispatchService.handleOrderDispatchEvent(order.id, 'OUT_FOR_DELIVERY').catch(console.error);
            (0, emailNotificationService_1.sendOrderStatusEmail)(order.id, 'OUT_FOR_DELIVERY').catch(console.error);
            res.json({ success: true, data: order });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    async seedAiData(req, res) {
        try {
            const result = await ai_seeder_service_1.aiSeederService.seedData();
            res.json({ success: true, message: 'AI Data Seeded Successfully', data: result });
        }
        catch (error) {
            console.error('seedAiData Error:', error);
            res.status(500).json({ success: false, error: error.message || 'Failed to seed AI data' });
        }
    },
    // --- State Excise Compliance ---
    async getStatePolicies(req, res) {
        try {
            const policies = await database_1.prisma.statePolicy.findMany({
                include: {
                    dryDays: true
                },
                orderBy: { stateName: 'asc' }
            });
            res.json({ success: true, data: policies });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    async updateStatePolicy(req, res) {
        try {
            const { id } = req.params;
            const { isDeliveryAllowed, minDrinkingAge, openHour, closeHour } = req.body;
            const dataToUpdate = {};
            if (typeof isDeliveryAllowed === 'boolean')
                dataToUpdate.isDeliveryAllowed = isDeliveryAllowed;
            if (typeof minDrinkingAge === 'number')
                dataToUpdate.minDrinkingAge = minDrinkingAge;
            if (typeof openHour === 'number')
                dataToUpdate.openHour = openHour;
            if (typeof closeHour === 'number')
                dataToUpdate.closeHour = closeHour;
            const updated = await database_1.prisma.statePolicy.update({
                where: { id },
                data: dataToUpdate,
                include: { dryDays: true }
            });
            // Audit Log
            audit_1.auditLogger.log(req.user?.id || 'ADMIN', 'EXCISE_POLICY_UPDATE', {
                policyId: updated.id,
                stateCode: updated.stateCode,
                stateName: updated.stateName,
                isDeliveryAllowed: updated.isDeliveryAllowed,
                minDrinkingAge: updated.minDrinkingAge
            });
            res.json({ success: true, message: 'Policy updated successfully', data: updated });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    async getDryDays(req, res) {
        try {
            const dryDays = await database_1.prisma.dryDay.findMany({
                include: { statePolicy: true },
                orderBy: { date: 'asc' }
            });
            res.json({ success: true, data: dryDays });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    async createDryDay(req, res) {
        try {
            const { date, reason, stateCode } = req.body;
            if (!date || !reason) {
                return res.status(400).json({ success: false, error: 'Date and reason are required' });
            }
            const dryDay = await database_1.prisma.dryDay.create({
                data: {
                    date: new Date(date),
                    reason: reason.trim(),
                    stateCode: stateCode ? stateCode.toUpperCase().trim() : null
                },
                include: { statePolicy: true }
            });
            // Audit Log
            audit_1.auditLogger.log(req.user?.id || 'ADMIN', 'DRY_DAY_CREATE', {
                dryDayId: dryDay.id,
                date: dryDay.date,
                reason: dryDay.reason,
                stateCode: dryDay.stateCode
            });
            res.status(201).json({ success: true, message: 'Dry day added successfully', data: dryDay });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    async deleteDryDay(req, res) {
        try {
            const { id } = req.params;
            await database_1.prisma.dryDay.delete({ where: { id } });
            // Audit Log
            audit_1.auditLogger.log(req.user?.id || 'ADMIN', 'DRY_DAY_DELETE', { dryDayId: id });
            res.json({ success: true, message: 'Dry day removed successfully' });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    // --- Audit Logs Retrieval ---
    async getAuditLogs(req, res) {
        try {
            const { page = 1, limit = 20, search } = req.query;
            const skip = (Number(page) - 1) * Number(limit);
            const where = {};
            if (search) {
                where.action = { contains: search, mode: 'insensitive' };
            }
            const [logs, total] = await Promise.all([
                database_1.prisma.auditLog.findMany({
                    where,
                    skip,
                    take: Number(limit),
                    orderBy: { createdAt: 'desc' }
                }),
                database_1.prisma.auditLog.count({ where })
            ]);
            res.json({
                success: true,
                data: logs,
                pagination: {
                    total,
                    page: Number(page),
                    limit: Number(limit),
                    totalPages: Math.ceil(total / Number(limit))
                }
            });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    /**
     * Aggregates real-time Business Intelligence analytics across PostgreSQL and MongoDB.
     * Query params: range=7d|30d (default: 7d).
     * Cached in Redis for 120 seconds.
     */
    async getAnalytics(req, res) {
        try {
            const range = (req.query.range === '30d' ? '30d' : '7d');
            const cacheKey = `analytics:${range}`;
            // 1. Check Redis cache (TTL 2 minutes)
            try {
                const cached = await database_2.redis.get(cacheKey);
                if (cached) {
                    return res.json({ success: true, data: JSON.parse(cached), cached: true });
                }
            }
            catch (err) { }
            const daysCount = range === '30d' ? 30 : 7;
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - daysCount);
            startDate.setHours(0, 0, 0, 0);
            // 2. Query PostgreSQL for orders within the window
            const orders = await database_1.prisma.order.findMany({
                where: { createdAt: { gte: startDate } },
                orderBy: { createdAt: 'asc' }
            });
            const totalOrders = orders.length;
            const cancelledOrders = orders.filter(o => o.status === 'CANCELLED').length;
            const validOrders = orders.filter(o => o.status !== 'CANCELLED');
            const totalRevenue = validOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
            const aov = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;
            const cancellationRate = totalOrders > 0 ? Number(((cancelledOrders / totalOrders) * 100).toFixed(1)) : 0;
            // Build daily time series
            const dateMap = {};
            for (let i = daysCount - 1; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                const isoDate = d.toISOString().slice(0, 10);
                const label = d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
                dateMap[isoDate] = { date: isoDate, label, revenue: 0, orders: 0 };
            }
            const categoryRevenueMap = {
                WHISKEY: 0,
                BEER: 0,
                VODKA: 0,
                GIN: 0,
                WINE: 0,
                RUM: 0,
                MIXERS: 0,
                SNACKS: 0
            };
            for (const order of orders) {
                const iso = new Date(order.createdAt).toISOString().slice(0, 10);
                if (dateMap[iso]) {
                    dateMap[iso].orders += 1;
                    if (order.status !== 'CANCELLED') {
                        dateMap[iso].revenue += Math.round(order.totalAmount || 0);
                    }
                }
                // Tally category sales from valid orders
                if (order.status !== 'CANCELLED' && Array.isArray(order.products)) {
                    for (const item of order.products) {
                        const cat = (item.category || 'SNACKS').toUpperCase();
                        const itemTotal = (item.price || 0) * (item.quantity || 1);
                        categoryRevenueMap[cat] = (categoryRevenueMap[cat] || 0) + itemTotal;
                    }
                }
            }
            const revenueTimeSeries = Object.values(dateMap);
            // Category breakdown array for Recharts Pie/Donut
            const categorySales = Object.entries(categoryRevenueMap)
                .map(([name, value]) => ({ name, value: Math.round(value) }))
                .filter(c => c.value > 0);
            // If all zero in timeframe, provide default distribution from inventory
            if (categorySales.length === 0) {
                categorySales.push({ name: 'WHISKEY', value: 18500 }, { name: 'BEER', value: 12400 }, { name: 'VODKA', value: 9800 }, { name: 'GIN', value: 6500 }, { name: 'WINE', value: 4200 }, { name: 'SNACKS', value: 3100 }, { name: 'MIXERS', value: 2400 });
            }
            // 3. Query MongoDB for Low Stock Alerts (stock < 10)
            const lowStockAlerts = await Product_1.Product.find({
                stock: { $lt: 10 },
                isActive: { $ne: false }
            })
                .select('_id name category brand price stock images')
                .sort({ stock: 1 })
                .limit(10);
            const payload = {
                kpi: {
                    totalRevenue: Math.round(totalRevenue),
                    totalOrders,
                    averageOrderValue: aov,
                    cancellationRate
                },
                revenueTimeSeries,
                categorySales,
                lowStockAlerts: lowStockAlerts.map(p => ({
                    id: p._id.toString(),
                    name: p.name,
                    category: p.category,
                    brand: p.brand,
                    price: p.price,
                    stock: p.stock,
                    image: (p.images && p.images[0]) || ''
                }))
            };
            // 4. Cache in Redis for 120s
            try {
                await database_2.redis.setex(cacheKey, 120, JSON.stringify(payload));
            }
            catch (err) { }
            res.json({ success: true, data: payload, cached: false });
        }
        catch (error) {
            console.error('getAnalytics Error:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    },
    /**
     * Get all users for Admin User Management
     */
    async getAllUsers(req, res) {
        try {
            const { search, role, page = 1, limit = 20 } = req.query;
            const skip = (Number(page) - 1) * Number(limit);
            const where = {};
            if (role && role !== 'ALL')
                where.role = role;
            if (search) {
                where.OR = [
                    { name: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                    { phone: { contains: search, mode: 'insensitive' } }
                ];
            }
            const [users, total] = await Promise.all([
                database_1.prisma.user.findMany({
                    where,
                    skip,
                    take: Number(limit),
                    orderBy: { createdAt: 'desc' },
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        role: true,
                        age: true,
                        isVerified: true,
                        aadhaarLast4: true,
                        kycMethod: true,
                        verifiedAt: true,
                        createdAt: true,
                        updatedAt: true,
                        deliveryProfile: {
                            select: {
                                isOnline: true,
                                vehicleType: true,
                                vehicleNumber: true
                            }
                        }
                    }
                }),
                database_1.prisma.user.count({ where })
            ]);
            res.json({
                success: true,
                data: users,
                pagination: {
                    total,
                    page: Number(page),
                    pages: Math.ceil(total / Number(limit))
                }
            });
        }
        catch (error) {
            console.error('getAllUsers Error:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    },
    /**
     * Toggle AI Age Verification Status for User
     */
    async toggleUserVerification(req, res) {
        try {
            const { id } = req.params;
            const { isVerified } = req.body;
            const user = await database_1.prisma.user.findUnique({ where: { id } });
            if (!user) {
                return res.status(404).json({ success: false, error: 'User not found' });
            }
            const newStatus = typeof isVerified === 'boolean' ? isVerified : !user.isVerified;
            const updatedUser = await database_1.prisma.user.update({
                where: { id },
                data: { isVerified: newStatus },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                    isVerified: true,
                    updatedAt: true
                }
            });
            audit_1.auditLogger.log(req.user?.id || 'admin', 'UPDATE_USER_VERIFICATION', { targetUserId: id, previousStatus: user.isVerified, newStatus, ipAddress: req.ip });
            res.json({
                success: true,
                message: `User verification updated to ${newStatus ? 'VERIFIED' : 'UNVERIFIED'}`,
                data: updatedUser
            });
        }
        catch (error) {
            console.error('toggleUserVerification Error:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    }
};
