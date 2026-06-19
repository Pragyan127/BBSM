import { createServer } from 'http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectDB } from './config/db.js';
import { initSocket } from './config/socket.js';
import { startExpiryJob } from './jobs/expireReservations.js';
import app from './app.js';

async function main() {
  await connectDB();

  const httpServer = createServer(app);
  initSocket(httpServer);
  startExpiryJob();

  httpServer.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'BBSM server listening');
  });

  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutdown signal received');
    httpServer.close(() => {
      logger.info('HTTP server closed');
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    logger.error({ reason }, 'Unhandled promise rejection');
  });
}

main();
