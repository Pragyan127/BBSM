import pino from 'pino';
import { env } from './env.js';

const transport =
  env.NODE_ENV !== 'production'
    ? { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss' } }
    : undefined;

export const logger = pino({ level: env.LOG_LEVEL }, transport ? pino.transport(transport) : undefined);
