import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Err } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Verifies the JWT from the Authorization header (Bearer) or httpOnly cookie.
 * Attaches the full user document to req.user.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  let token;

  // 1. Prefer httpOnly cookie (web clients)
  if (req.cookies?.accessToken) {
    token = req.cookies.accessToken;
  }

  // 2. Fall back to Authorization: Bearer <token> (API / mobile)
  const authHeader = req.headers.authorization;
  if (!token && authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice(7);
  }

  if (!token) {
    throw Err.unauthorized('No access token provided');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid access token';
    throw Err.unauthorized(message);
  }

  const user = await User.findById(payload.sub).lean();
  if (!user || !user.isActive) {
    throw Err.unauthorized('User not found or inactive');
  }

  req.user = user;
  next();
});

/**
 * Same as authenticate but does NOT throw — attaches req.user if token valid,
 * otherwise leaves req.user undefined. Used for public routes that optionally
 * benefit from knowing who the caller is.
 */
export const optionalAuthenticate = asyncHandler(async (req, _res, next) => {
  try {
    await authenticate(req, _res, next);
  } catch {
    next();
  }
});
