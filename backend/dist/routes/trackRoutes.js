"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const kafka_1 = require("../config/kafka");
const socket_1 = require("../controllers/socket");
const router = express_1.default.Router();
router.post('/simulate', async (req, res) => {
    try {
        const { orderId } = req.body;
        if (!orderId) {
            return res.status(400).json({ success: false, error: 'orderId is required' });
        }
        // Starting coordinates (Store Hub)
        let lat = 28.4595;
        let lng = 77.0266;
        let step = 0;
        const interval = setInterval(async () => {
            step++;
            // Simulate real-time movement toward destination
            lat += 0.00015 * (Math.random() > 0.4 ? 1 : -1) + 0.0003;
            lng += 0.00015 * (Math.random() > 0.4 ? 1 : -1) + 0.0003;
            const payload = {
                orderId,
                partnerId: 'simulate-partner-123',
                lat,
                lng,
                timestamp: new Date().toISOString()
            };
            // 1. Direct Socket.io emission so live Leaflet map works even when Kafka is disabled
            try {
                const io = (0, socket_1.getIO)();
                if (io) {
                    io.to(`order:${orderId}`).emit('partnerLocationUpdate', {
                        lat,
                        lng,
                        timestamp: payload.timestamp
                    });
                }
            }
            catch (sockErr) {
                // Socket emission error ignored
            }
            // 2. Publish to Kafka if Kafka is enabled
            if (process.env.ENABLE_KAFKA !== 'false') {
                try {
                    await kafka_1.producer.send({
                        topic: 'delivery-location-updates',
                        messages: [{ value: JSON.stringify(payload) }]
                    });
                }
                catch (err) {
                    console.warn('[Simulator] Kafka publish skipped/failed:', err?.message);
                }
            }
            console.log(`[Simulator] Pushed GPS location step ${step}/20 for order ${orderId}: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
            if (step >= 20) {
                clearInterval(interval);
                console.log(`[Simulator] Finished simulation for order ${orderId}`);
            }
        }, 2000);
        res.status(200).json({ success: true, message: 'Simulation started for order ' + orderId });
    }
    catch (error) {
        console.error('Simulation error:', error);
        res.status(500).json({ success: false, error: 'Simulation failed to start' });
    }
});
exports.default = router;
