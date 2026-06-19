import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

let io;

export function initSocket(httpServer) {
  const allowedOrigins = env.CORS_ORIGINS.split(',').map((o) => o.trim());

  io = new Server(httpServer, {
    cors: { origin: allowedOrigins, credentials: true },
    pingTimeout: 60_000,
  });

  // Wire Redis adapter for multi-process deployments (optional — skipped if REDIS_URL absent)
  if (env.REDIS_URL) {
    try {
      const pubClient = new Redis(env.REDIS_URL, { lazyConnect: true }).on('error', (e) => logger.warn({ e }, 'Redis pub error'));
      const subClient = pubClient.duplicate();
      pubClient.connect().then(() => subClient.connect()).then(() => {
        io.adapter(createAdapter(pubClient, subClient));
        logger.info('Socket.io Redis adapter connected');
      }).catch((e) => logger.warn({ e }, 'Redis adapter init failed — using in-memory adapter'));
    } catch (e) {
      logger.warn({ e }, 'Redis adapter setup skipped');
    }
  }

  io.on('connection', (socket) => {
    logger.debug({ socketId: socket.id }, 'Socket connected');

    // Clients join a room per store to get store-specific updates
    socket.on('join:store', (storeId) => {
      socket.join(`store:${storeId}`);
      logger.debug({ socketId: socket.id, storeId }, 'Socket joined store room');
    });

    socket.on('leave:store', (storeId) => {
      socket.leave(`store:${storeId}`);
    });

    socket.on('disconnect', () => {
      logger.debug({ socketId: socket.id }, 'Socket disconnected');
    });
  });

  logger.info('Socket.io initialized');
  return io;
}

// Emit a stock update to all clients watching a specific store
export function emitStockUpdate(storeId, productId, stockData) {
  if (!io) return;
  io.to(`store:${storeId}`).emit('stock:update', { productId: productId.toString(), ...stockData });
}

// Emit an order status change
export function emitOrderUpdate(userId, order) {
  if (!io) return;
  io.to(`user:${userId}`).emit('order:update', order);
}

export function getIo() { return io; }
