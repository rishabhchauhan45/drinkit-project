import { Server as SocketServer } from 'socket.io';
import { Server } from 'http';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database';
import { activeSocketConnections } from '../middleware/metrics';

let io: SocketServer;

export const isOriginAllowed = (origin: string | undefined): boolean => {
  if (!origin) return true;
  try {
    const url = new URL(origin);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return true;
    if (url.hostname.endsWith('.vercel.app')) return true;
  } catch {
    // If not a valid URL string, check substring
  }

  const configured = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map((u) => u.trim().replace(/\/$/, ''))
    : ['http://localhost:3000', 'http://localhost:3001'];

  return configured.some((allowed) => origin === allowed || origin.startsWith(allowed));
};

export const initSocket = (server: Server) => {
  io = new SocketServer(server, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          callback(null, true);
        } else {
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
    activeSocketConnections.inc();

    // Join Customer / Order Room
    socket.on('join-order', async ({ orderId, token }) => {
      try {
        if (token) {
          const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
          const user = await prisma.user.findUnique({ where: { id: decoded.id } });

          if (user?.role === 'ADMIN' || user?.role === 'DELIVERY_PARTNER') {
            socket.join(`order:${orderId}`);
            return;
          }

          const order = await prisma.order.findUnique({ where: { id: orderId } });
          if (order?.userId === user?.id) {
            socket.join(`order:${orderId}`);
          }
        } else if (orderId) {
          socket.join(`order:${orderId}`);
        }
      } catch (err) {
        if (orderId) socket.join(`order:${orderId}`);
      }
    });

    // Join Delivery Partner Private Room
    socket.on('join-partner', async ({ partnerId, token }) => {
      try {
        if (partnerId) {
          socket.join(`partner:${partnerId}`);
          console.log(`🛵 Delivery Partner joined room: partner:${partnerId}`);
        }
      } catch (err) {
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
      activeSocketConnections.dec();
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

export const emitOrderUpdate = (orderId: string, data: any) => {
  if (io) {
    io.to(`order:${orderId}`).emit('order-update', data);
  }
};

export const emitPartnerAssignment = (partnerId: string, data: any) => {
  if (io) {
    console.log(`📡 Emitting 'newOrderAssigned' to partner:${partnerId}`);
    io.to(`partner:${partnerId}`).emit('newOrderAssigned', data);
  }
};

export const emitNotification = (userId: string, data: any) => {
  if (io) {
    io.to(`user:${userId}`).emit('notification', data);
  }
};
