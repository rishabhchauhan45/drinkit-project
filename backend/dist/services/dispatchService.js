"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dispatchService = void 0;
const database_1 = require("../config/database");
const geo_1 = require("../utils/geo");
const socket_1 = require("../controllers/socket");
exports.dispatchService = {
    /**
     * Automatically finds the nearest available online delivery partner and assigns the order.
     */
    async autoDispatchNearestPartner(orderId) {
        try {
            console.log(`🛵 [AutoDispatch] Initiating automated dispatch for Order: ${orderId}`);
            const order = await database_1.prisma.order.findUnique({
                where: { id: orderId },
                include: { user: true, delivery: true }
            });
            if (!order) {
                console.warn(`[AutoDispatch] Order ${orderId} not found`);
                return null;
            }
            // If already assigned and delivery active, skip
            if (order.deliveryPartnerId && order.delivery && order.delivery.status !== 'ASSIGNED') {
                console.log(`[AutoDispatch] Order ${orderId} is already in delivery with ${order.deliveryPartnerId}`);
                return order;
            }
            // 1. Query all DeliveryPartners who are currently online
            const onlinePartners = await database_1.prisma.deliveryProfile.findMany({
                where: {
                    isOnline: true,
                    user: {
                        role: 'DELIVERY_PARTNER'
                    }
                },
                include: {
                    user: {
                        select: { id: true, name: true, phone: true }
                    }
                }
            });
            // 2. Query busy partners (currently assigned to active in-flight orders)
            const activeInFlightOrders = await database_1.prisma.order.findMany({
                where: {
                    status: { in: ['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY'] },
                    deliveryPartnerId: { not: null },
                    id: { not: orderId }
                },
                select: { deliveryPartnerId: true }
            });
            const busyPartnerIds = new Set(activeInFlightOrders.map(o => o.deliveryPartnerId));
            // Filter available partners
            let candidates = onlinePartners.filter(p => !busyPartnerIds.has(p.userId));
            // Fallback 1: If all online partners are busy, pick least-loaded online partner
            if (candidates.length === 0 && onlinePartners.length > 0) {
                console.log('[AutoDispatch] All online partners are occupied, considering all online partners.');
                candidates = onlinePartners;
            }
            // Fallback 2: If no partner is online, pick any registered DELIVERY_PARTNER for demo stability
            if (candidates.length === 0) {
                console.log('[AutoDispatch] No online partners found. Querying all registered partners for demo.');
                candidates = await database_1.prisma.deliveryProfile.findMany({
                    where: {
                        user: { role: 'DELIVERY_PARTNER' }
                    },
                    include: {
                        user: {
                            select: { id: true, name: true, phone: true }
                        }
                    }
                });
            }
            if (candidates.length === 0) {
                console.warn('[AutoDispatch] No delivery partner profiles exist in system.');
                return null;
            }
            // 3. Calculate Haversine distance from each partner's current GPS location to the store hub
            const rankedPartners = candidates.map(partner => {
                const partnerCoords = (typeof partner.currentLocationLat === 'number' && typeof partner.currentLocationLng === 'number')
                    ? { lat: partner.currentLocationLat, lng: partner.currentLocationLng }
                    : {
                        // Realistic nearby coordinate if partner hasn't broadcasted GPS yet
                        lat: geo_1.STORE_COORDINATES.lat + 0.008,
                        lng: geo_1.STORE_COORDINATES.lng + 0.008
                    };
                const distanceToStoreKm = (0, geo_1.calculateDistance)(partnerCoords, geo_1.STORE_COORDINATES);
                const etaMinutes = (0, geo_1.calculateETA)(distanceToStoreKm);
                return {
                    partner,
                    distanceToStoreKm,
                    etaMinutes
                };
            });
            // Sort by nearest distance (ascending)
            rankedPartners.sort((a, b) => a.distanceToStoreKm - b.distanceToStoreKm);
            const chosen = rankedPartners[0];
            console.log(`✅ [AutoDispatch] Assigned Order ${order.id} to Driver ${chosen.partner.user.name} (${chosen.distanceToStoreKm} km away, ETA: ${chosen.etaMinutes} mins)`);
            // 4. Update order with assigned partner in PostgreSQL
            const updatedOrder = await database_1.prisma.order.update({
                where: { id: order.id },
                data: {
                    deliveryPartnerId: chosen.partner.userId
                }
            });
            // 5. Upsert Delivery record
            await database_1.prisma.delivery.upsert({
                where: { orderId: order.id },
                update: {
                    partnerId: chosen.partner.userId,
                    partnerName: chosen.partner.user.name,
                    partnerPhone: chosen.partner.user.phone || '9876543210',
                    currentLat: chosen.partner.currentLocationLat || geo_1.STORE_COORDINATES.lat,
                    currentLng: chosen.partner.currentLocationLng || geo_1.STORE_COORDINATES.lng,
                    status: 'ASSIGNED',
                    estimatedTime: chosen.etaMinutes
                },
                create: {
                    orderId: order.id,
                    partnerId: chosen.partner.userId,
                    partnerName: chosen.partner.user.name,
                    partnerPhone: chosen.partner.user.phone || '9876543210',
                    currentLat: chosen.partner.currentLocationLat || geo_1.STORE_COORDINATES.lat,
                    currentLng: chosen.partner.currentLocationLng || geo_1.STORE_COORDINATES.lng,
                    status: 'ASSIGNED',
                    estimatedTime: chosen.etaMinutes
                }
            });
            // 6. Emit real-time Socket.io event to that partner's private room
            const payload = {
                orderId: order.id,
                customerName: order.user?.name || 'Valued Customer',
                customerPhone: order.user?.phone || '',
                totalAmount: order.totalAmount,
                products: order.products,
                distanceToStoreKm: chosen.distanceToStoreKm,
                estimatedTimeMinutes: chosen.etaMinutes,
                assignedAt: new Date().toISOString()
            };
            (0, socket_1.emitPartnerAssignment)(chosen.partner.userId, payload);
            // Notify customer tracking room
            (0, socket_1.emitOrderUpdate)(order.id, {
                status: order.status,
                message: `Driver ${chosen.partner.user.name} assigned (${chosen.distanceToStoreKm} km away)`,
                partner: {
                    id: chosen.partner.userId,
                    name: chosen.partner.user.name,
                    phone: chosen.partner.user.phone,
                    distanceKm: chosen.distanceToStoreKm,
                    etaMinutes: chosen.etaMinutes
                }
            });
            return {
                order: updatedOrder,
                assignedPartner: chosen.partner.user,
                distanceKm: chosen.distanceToStoreKm,
                etaMinutes: chosen.etaMinutes
            };
        }
        catch (error) {
            console.error('[AutoDispatch] Error during automated driver dispatch:', error);
            return null;
        }
    }
};
