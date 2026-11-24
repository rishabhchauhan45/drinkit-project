import express from 'express';
import { producer } from '../config/kafka';
import { getIO } from '../controllers/socket';

const router = express.Router();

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
        const io = getIO();
        if (io) {
          io.to(`order:${orderId}`).emit('partnerLocationUpdate', {
            lat,
            lng,
            timestamp: payload.timestamp
          });
        }
      } catch (sockErr) {
        // Socket emission error ignored
      }

      // 2. Publish to Kafka if Kafka is enabled
      if (process.env.ENABLE_KAFKA !== 'false') {
        try {
          await producer.send({
            topic: 'delivery-location-updates',
            messages: [{ value: JSON.stringify(payload) }]
          });
        } catch (err) {
          console.warn('[Simulator] Kafka publish skipped/failed:', (err as any)?.message);
        }
      }

      console.log(`[Simulator] Pushed GPS location step ${step}/20 for order ${orderId}: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);

      if (step >= 20) {
        clearInterval(interval);
        console.log(`[Simulator] Finished simulation for order ${orderId}`);
      }
    }, 2000);

    res.status(200).json({ success: true, message: 'Simulation started for order ' + orderId });
  } catch (error) {
    console.error('Simulation error:', error);
    res.status(500).json({ success: false, error: 'Simulation failed to start' });
  }
});

export default router;
