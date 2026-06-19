import { AppError } from '../utils/AppError.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'field';
    return res.status(409).json({
      success: false,
      code: 'DUPLICATE_KEY',
      message: `${field} already exists`,
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((e) => e.message).join(', ');
    return res.status(422).json({ success: false, code: 'VALIDATION_ERROR', message });
  }

  // Known operational errors
  if (err instanceof AppError && err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
    });
  }

  // Unknown / programming errors — log full detail, hide from client in production
  logger.error({ err, req: { method: req.method, url: req.url } }, 'Unhandled error');

  return res.status(500).json({
    success: false,
    code: 'INTERNAL_ERROR',
    message: env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message,
    ...(env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
}
