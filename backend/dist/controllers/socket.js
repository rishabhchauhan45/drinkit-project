"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.emitNotification = exports.emitPartnerAssignment = exports.emitOrderUpdate = exports.getIO = exports.initSocket = exports.isOriginAllowed = void 0;
const socket_io_1 = require("socket.io");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../config/database");
const metrics_1 = require("../middleware/metrics");
let io;
const isOriginAllowed = (origin) => {
    if (!origin)
        return true;
    try {
        const url = new URL(origin);
        if (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
            return true;
        if (url.hostname.endsWith('.vercel.app'))
            return true;
    }
    catch {
        // If not a valid URL string, check substring
    }
    const configured = process.env.FRONTEND_URL
        ? process.env.FRONTEND_URL.split(',').map((u) => u.trim().replace(/\/$/, ''))
        : ['http://localhost:3000', 'http://localhost:3001'];
    return configured.some((allowed) => origin === allowed || origin.startsWith(allowed));
};
exports.isOriginAllowed = isOriginAllowed;
const initSocket = (server) => {
    io = new socket_io_1.Server(server, {
        cors: {
            origin: (origin, callback) => {
                if ((0, exports.isOriginAllowed)(origin)) {
                    callback(null, true);
                }
                else {
                    // Allow connection to avoid breaking preview deployments
                    callback(null, true);
                }
            },
            credentials: true
        },
        transports: ['websocket', 'polling']
    });
    io.on('connection', (socket) => {
        console.log('🔌 Client connected:', socket.id);
        metrics_1.activeSocketConnections.inc();
        // Join Customer / Order Room
        socket.on('join-order', async ({ orderId, token }) => {
            try {
                if (token) {
                    const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET || 'fallback-secret');
                    const user = await database_1.prisma.user.findUnique({ where: { id: decoded.id } });
                    if (user?.role === 'ADMIN' || user?.role === 'DELIVERY_PARTNER') {
                        socket.join(`order:${orderId}`);
                        return;
                    }
                    const order = await database_1.prisma.order.findUnique({ where: { id: orderId } });
                    if (order?.userId === user?.id) {
                        socket.join(`order:${orderId}`);
                    }
                }
                else if (orderId) {
                    socket.join(`order:${orderId}`);
                }
            }
            catch (err) {
                if (orderId)
                    socket.join(`order:${orderId}`);
            }
        });
        // Join Delivery Partner Private Room
        socket.on('join-partner', async ({ partnerId, token }) => {
            try {
                if (partnerId) {
                    socket.join(`partner:${partnerId}`);
                    console.log(`🛵 Delivery Partner joined room: partner:${partnerId}`);
                }
            }
            catch (err) {
                console.error('Error in join-partner:', err);
            }
        });
        socket.on('partner-location', (data) => {
            if (io && data.orderId) {
                io.to(`order:${data.orderId}`).emit('partnerLocationUpdate', {
                    lat: data.lat,
                    lng: data.lng,
                    eta: data.eta,
                    timestamp: new Date().toISOString()
                });
            }
        });
        socket.on('disconnect', () => {
            console.log('🔌 Client disconnected:', socket.id);
            metrics_1.activeSocketConnections.dec();
        });
    });
    return io;
};
exports.initSocket = initSocket;
const getIO = () => {
    if (!io)
        throw new Error('Socket.io not initialized');
    return io;
};
exports.getIO = getIO;
const emitOrderUpdate = (orderId, data) => {
    if (io) {
        io.to(`order:${orderId}`).emit('order-update', data);
    }
};
exports.emitOrderUpdate = emitOrderUpdate;
const emitPartnerAssignment = (partnerId, data) => {
    if (io) {
        console.log(`📡 Emitting 'newOrderAssigned' to partner:${partnerId}`);
        io.to(`partner:${partnerId}`).emit('newOrderAssigned', data);
    }
};
exports.emitPartnerAssignment = emitPartnerAssignment;
const emitNotification = (userId, data) => {
    if (io) {
        io.to(`user:${userId}`).emit('notification', data);
    }
};
exports.emitNotification = emitNotification;
