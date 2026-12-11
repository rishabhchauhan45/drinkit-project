"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deliveryController = void 0;
const database_1 = require("../config/database");
const socket_1 = require("./socket");
const kafka_1 = require("../config/kafka");
const rlsContext_1 = require("../db/rlsContext");
const ghlDispatchService_1 = require("../services/ghlDispatchService");
const emailNotificationService_1 = require("../services/emailNotificationService");
function getDeliveryRlsContext(req) {
    return req.rlsContext || (0, rlsContext_1.buildRlsContextFromUser)(req.user);
}
exports.deliveryController = {
    // Fetch orders assigned to the logged-in delivery partner
    async getAssignedOrders(req, res) {
        try {
            const orders = await (0, rlsContext_1.withRlsTransaction)(database_1.prisma, getDeliveryRlsContext(req), (tx) => tx.order.findMany({
                where: { deliveryPartnerId: req.user.id },
                include: {
                    user: {
                        select: {
                            name: true,
                            phone: true,
                            addresses: {
                                take: 1,
                                orderBy: { isDefault: 'desc' },
                                select: { address: true, landmark: true, lat: true, lng: true }
                            }
                        }
                    },
                    delivery: true,
                },
                orderBy: { updatedAt: 'desc' }
            }));
            res.json({ success: true, data: orders });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    // Update order status (only if assigned to this partner)
    async updateOrderStatus(req, res) {
        try {
            const { status } = req.body;
            const orderId = req.params.id;
            const rlsCtx = getDeliveryRlsContext(req);
            const validStatuses = ['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({ success: false, error: 'Invalid status update for delivery partner' });
            }
            const result = await (0, rlsContext_1.withRlsTransaction)(database_1.prisma, rlsCtx, async (tx) => {
                const order = await tx.order.findUnique({ where: { id: orderId } });
                if (!order)
                    return { errorStatus: 404, error: 'Order not found' };
                if (order.deliveryPartnerId !== req.user.id) {
                    return { errorStatus: 403, error: 'Unauthorized: Order not assigned to you' };
                }
                const updatedOrder = await tx.order.update({
                    where: { id: orderId },
                    data: { status }
                });
                await tx.$executeRaw `
          UPDATE dispatch_assignments
          SET
            status = ${status.toLowerCase()},
            delivered_at = CASE WHEN ${status === 'DELIVERED'} THEN COALESCE(delivered_at, NOW()) ELSE delivered_at END
          WHERE order_id = ${orderId}
        `.catch(() => { });
                return { updatedOrder };
            });
            if ('error' in result) {
                return res.status(result.errorStatus).json({ success: false, error: result.error });
            }
            const { updatedOrder } = result;
            (0, socket_1.emitOrderUpdate)(updatedOrder.id, { status, message: `Order is now ${status}` });
            ghlDispatchService_1.ghlDispatchService.handleOrderDispatchEvent(updatedOrder.id, status).catch(console.error);
            (0, emailNotificationService_1.sendOrderStatusEmail)(updatedOrder.id, status).catch(console.error);
            res.json({ success: true, data: updatedOrder });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    // Update partner location via direct Socket.io + persistent DB + Kafka fallback
    async updateLocation(req, res) {
        try {
            const { lat, lng, orderId } = req.body;
            const partnerId = req.user.id;
            const payload = {
                orderId,
                lat: Number(lat),
                lng: Number(lng),
                partnerId,
                timestamp: new Date().toISOString()
            };
            // 1. Direct Socket.io emission so live Leaflet map works immediately in production
            try {
                const io = (0, socket_1.getIO)();
                if (io && orderId) {
                    io.to(`order:${orderId}`).emit('partnerLocationUpdate', {
                        lat: payload.lat,
                        lng: payload.lng,
                        partnerId,
                        timestamp: payload.timestamp
                    });
                }
            }
            catch (sockErr) {
                console.warn('Socket emission warning in updateLocation:', sockErr?.message);
            }
            // 2. Persist latest coordinates in PostgreSQL DeliveryProfile
            try {
                await database_1.prisma.deliveryProfile.updateMany({
                    where: { userId: partnerId },
                    data: {
                        currentLocationLat: payload.lat,
                        currentLocationLng: payload.lng,
                        updatedAt: new Date()
                    }
                });
            }
            catch (dbErr) {
                // Non-fatal if profile not created yet
            }
            // 3. Publish to Kafka if Kafka is enabled
            if (process.env.ENABLE_KAFKA === 'true') {
                try {
                    await kafka_1.producer.send({
                        topic: 'delivery-location-updates',
                        messages: [{ value: JSON.stringify(payload) }]
                    });
                }
                catch (kafkaError) {
                    console.warn('Failed to publish location to Kafka:', kafkaError?.message);
                }
            }
            // Return 202 Accepted immediately
            res.status(202).json({ success: true, message: 'Location update accepted' });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    },
    // Set partner online/offline
    async toggleOnlineStatus(req, res) {
        try {
            const { isOnline } = req.body;
            const partnerId = req.user.id;
            const profile = await database_1.prisma.deliveryProfile.upsert({
                where: { userId: partnerId },
                update: { isOnline },
                create: {
                    userId: partnerId,
                    vehicleType: 'UNKNOWN',
                    vehicleNumber: 'UNKNOWN',
                    isOnline
                }
            });
            res.json({ success: true, data: profile });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    }
};
