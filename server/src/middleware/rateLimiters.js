import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const jsonLimitHandler = (_req, res) => {
  res.status(429).json({
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many requests — please try again later.',
  });
};

export const authLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_AUTH_WINDOW_MS,
  max: env.RATE_LIMIT_AUTH_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: jsonLimitHandler,
  skipSuccessfulRequests: false,
});

export const cartLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: jsonLimitHandler,
});

export const checkoutLimiter = rateLimit({
  windowMs: 10 * 60_000,
  max: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: jsonLimitHandler,
});

export const posLimiter = rateLimit({
  windowMs: 60_000,
  max: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: jsonLimitHandler,
  keyGenerator: (req) => req.user?.id ?? req.ip,
});
