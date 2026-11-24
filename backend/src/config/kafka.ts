import { Kafka, Producer, Consumer, logLevel } from 'kafkajs';

const kafkaBrokers = process.env.KAFKA_BROKERS ? process.env.KAFKA_BROKERS.split(',') : ['localhost:9092'];

export const kafka = new Kafka({
  clientId: 'drinkit-backend',
  brokers: kafkaBrokers,
  ssl: !!process.env.KAFKA_USERNAME,
  sasl: process.env.KAFKA_USERNAME && process.env.KAFKA_PASSWORD ? {
    mechanism: 'scram-sha-256',
    username: process.env.KAFKA_USERNAME,
    password: process.env.KAFKA_PASSWORD,
  } : undefined,
  logLevel: logLevel.NOTHING,
  retry: {
    initialRetryTime: 300,
    retries: 1,
  }
});

export const producer: Producer = kafka.producer();
export const consumer: Consumer = kafka.consumer({ groupId: 'delivery-tracking-group' });

export const connectKafka = async () => {
  if (process.env.ENABLE_KAFKA !== 'true') {
    console.log('ℹ️ Kafka disabled via env - using direct Socket.io mode');
    return;
  }

  try {
    await producer.connect();
    console.log('✅ Kafka Producer connected');

    await consumer.connect();
    console.log('✅ Kafka Consumer connected');
  } catch (error: any) {
    console.warn('⚠️ Failed to connect to Kafka brokers (falling back to direct Socket.io mode):', error.message || error);
    // Intentionally non-fatal to allow running locally and on free-tier cloud without Docker Kafka
  }
};
