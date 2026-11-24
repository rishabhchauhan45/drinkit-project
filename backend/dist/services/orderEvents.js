"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.produceOrderEvent = void 0;
const kafka_1 = require("../config/kafka");
const notificationConsumer_1 = require("./notificationConsumer");
/**
 * Publishes an order lifecycle event to the Kafka 'order-events' topic.
 * Gracefully falls back to direct execution if Kafka is disabled or unavailable.
 */
const produceOrderEvent = async (event, orderId, metadata) => {
    const payload = {
        event,
        orderId,
        metadata,
        timestamp: Date.now()
    };
    if (process.env.ENABLE_KAFKA !== 'false') {
        try {
            await kafka_1.producer.send({
                topic: 'order-events',
                messages: [
                    {
                        key: orderId,
                        value: JSON.stringify(payload)
                    }
                ]
            });
            console.log(`📡 [Kafka Producer] Sent '${event}' for order #${orderId.slice(-6).toUpperCase()} to 'order-events'`);
            return;
        }
        catch (err) {
            console.warn(`⚠️ [Kafka Producer] Failed to send '${event}' event to Kafka (${err.message}). Falling back to internal event pipeline.`);
        }
    }
    // Graceful fallback for local development or when Kafka is disabled
    try {
        await (0, notificationConsumer_1.handleOrderEvent)(payload);
    }
    catch (err) {
        console.error(`[OrderEvents] Error in internal handler for '${event}':`, err);
    }
};
exports.produceOrderEvent = produceOrderEvent;
