"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectKafka = exports.consumer = exports.producer = exports.kafka = void 0;
const kafkajs_1 = require("kafkajs");
const kafkaBrokers = process.env.KAFKA_BROKERS ? process.env.KAFKA_BROKERS.split(',') : ['localhost:9092'];
exports.kafka = new kafkajs_1.Kafka({
    clientId: 'drinkit-backend',
    brokers: kafkaBrokers,
    ssl: !!process.env.KAFKA_USERNAME,
    sasl: process.env.KAFKA_USERNAME && process.env.KAFKA_PASSWORD ? {
        mechanism: 'scram-sha-256',
        username: process.env.KAFKA_USERNAME,
        password: process.env.KAFKA_PASSWORD,
    } : undefined,
    logLevel: kafkajs_1.logLevel.NOTHING,
    retry: {
        initialRetryTime: 300,
        retries: 1,
    }
});
exports.producer = exports.kafka.producer();
exports.consumer = exports.kafka.consumer({ groupId: 'delivery-tracking-group' });
const connectKafka = async () => {
    if (process.env.ENABLE_KAFKA !== 'true') {
        console.log('ℹ️ Kafka disabled via env - using direct Socket.io mode');
        return;
    }
    try {
        await exports.producer.connect();
        console.log('✅ Kafka Producer connected');
        await exports.consumer.connect();
        console.log('✅ Kafka Consumer connected');
    }
    catch (error) {
        console.warn('⚠️ Failed to connect to Kafka brokers (falling back to direct Socket.io mode):', error.message || error);
        // Intentionally non-fatal to allow running locally and on free-tier cloud without Docker Kafka
    }
};
exports.connectKafka = connectKafka;
