import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

export async function connectDB() {
  try {
    await mongoose.connect(env.MONGO_URI, {
      // Replica set is declared in the URI; these options tune the driver
      serverSelectionTimeoutMS: 5_000,
      heartbeatFrequencyMS: 10_000,
    });
    logger.info({ uri: env.MONGO_URI.replace(/\/\/.*@/, '//***@') }, 'MongoDB connected');
  } catch (err) {
    logger.fatal({ err }, 'MongoDB connection failed');
    process.exit(1);
  }

  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));
}
