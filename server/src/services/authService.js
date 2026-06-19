import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Err } from '../utils/AppError.js';
import { logger } from '../config/logger.js';

// ── Token helpers ─────────────────────────────────────────────────

function signAccessToken(userId, role) {
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
    issuer: 'bbsm',
    audience: 'bbsm-client',
  });
}

function signRefreshToken(userId) {
  return jwt.sign({ sub: userId }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    issuer: 'bbsm',
    audience: 'bbsm-refresh',
  });
}

function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, env.JWT_REFRESH_SECRET, {
      issuer: 'bbsm',
      audience: 'bbsm-refresh',
    });
  } catch {
    throw Err.unauthorized('Invalid or expired refresh token');
  }
}

function tokenPair(userId, role) {
  return {
    accessToken: signAccessToken(userId, role),
    refreshToken: signRefreshToken(userId),
  };
}

// ── Auth operations ───────────────────────────────────────────────

export async function register({ name, email, phone, password }) {
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw Err.conflict('An account with this email already exists', 'EMAIL_TAKEN');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({ name, email, phone, passwordHash });

  logger.info({ userId: user._id }, 'New user registered');
  return sanitize(user);
}

export async function login({ email, password }) {
  // Select passwordHash explicitly (it's excluded by default)
  const user = await User.findOne({ email }).select('+passwordHash +refreshTokens');
  if (!user || !user.isActive) {
    throw Err.unauthorized('Invalid email or password');
  }

  const valid = await user.comparePassword(password);
  if (!valid) {
    throw Err.unauthorized('Invalid email or password');
  }

  const { accessToken, refreshToken } = tokenPair(user._id, user.role);

  // Store hashed refresh token (limits token to one-at-a-time per refresh cycle)
  const hashedRt = await User.hashPassword(refreshToken);
  user.refreshTokens = [hashedRt, ...(user.refreshTokens ?? [])].slice(0, 5); // cap at 5 devices
  user.lastLoginAt = new Date();
  await user.save();

  logger.info({ userId: user._id }, 'User logged in');
  return { user: sanitize(user), accessToken, refreshToken };
}

export async function refreshTokens(rawRefreshToken) {
  const payload = verifyRefreshToken(rawRefreshToken);
  const user = await User.findById(payload.sub).select('+refreshTokens');

  if (!user || !user.isActive) {
    throw Err.unauthorized('Invalid refresh token');
  }

  // Validate the token against stored hashes (rotation check)
  let matchIndex = -1;
  for (let i = 0; i < (user.refreshTokens ?? []).length; i++) {
    const match = await bcryptCompare(rawRefreshToken, user.refreshTokens[i]);
    if (match) { matchIndex = i; break; }
  }

  if (matchIndex === -1) {
    // Possible token reuse — invalidate all refresh tokens (security measure)
    user.refreshTokens = [];
    await user.save();
    logger.warn({ userId: user._id }, 'Refresh token reuse detected — all tokens revoked');
    throw Err.unauthorized('Refresh token reuse detected. Please log in again.');
  }

  const { accessToken, refreshToken: newRefreshToken } = tokenPair(user._id, user.role);
  const hashedNew = await User.hashPassword(newRefreshToken);

  // Replace old token with new one (rotation)
  user.refreshTokens[matchIndex] = hashedNew;
  await user.save();

  return { accessToken, refreshToken: newRefreshToken };
}

export async function logout(userId, rawRefreshToken) {
  const user = await User.findById(userId).select('+refreshTokens');
  if (!user) { return; }

  if (rawRefreshToken) {
    // Remove only the current device's token
    const filtered = [];
    for (const stored of user.refreshTokens ?? []) {
      const match = await bcryptCompare(rawRefreshToken, stored);
      if (!match) { filtered.push(stored); }
    }
    user.refreshTokens = filtered;
  } else {
    // Logout from all devices
    user.refreshTokens = [];
  }

  await user.save();
  logger.info({ userId }, 'User logged out');
}

// ── Helpers ───────────────────────────────────────────────────────

async function bcryptCompare(plain, hash) {
  try {
    const bcrypt = await import('bcrypt');
    return bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

function sanitize(user) {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.passwordHash;
  delete obj.refreshTokens;
  return obj;
}
