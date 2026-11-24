import { producer } from '../config/kafka';
import { handleOrderEvent } from './notificationConsumer';

export type OrderEventType = 'ORDER_CONFIRMED' | 'OUT_FOR_DELIVERY' | 'DELIVERED';

export interface OrderEventPayload {
  event: OrderEventType;
  orderId: string;
  metadata?: any;
  timestamp?: number;
}

/**
 * Publishes an order lifecycle event to the Kafka 'order-events' topic.
 * Gracefully falls back to direct execution if Kafka is disabled or unavailable.
 */
export const produceOrderEvent = async (
  event: OrderEventType,
  orderId: string,
  metadata?: any
): Promise<void> => {
  const payload: OrderEventPayload = {
    event,
    orderId,
    metadata,
    timestamp: Date.now()
  };

  if (process.env.ENABLE_KAFKA !== 'false') {
    try {
      await producer.send({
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
    } catch (err: any) {
      console.warn(`⚠️ [Kafka Producer] Failed to send '${event}' event to Kafka (${err.message}). Falling back to internal event pipeline.`);
    }
  }

  // Graceful fallback for local development or when Kafka is disabled
  try {
    await handleOrderEvent(payload);
  } catch (err) {
    console.error(`[OrderEvents] Error in internal handler for '${event}':`, err);
  }
};

