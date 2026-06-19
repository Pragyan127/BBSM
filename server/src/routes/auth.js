import { Router } from 'express';
import crypto from 'crypto';
import { authLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { User } from '../models/User.js';
import { Err } from '../utils/AppError.js';
import {
  registerSchema,
  loginSchema,
  refreshSchema,
} from '../validators/authSchemas.js';
import * as authService from '../services/authService.js';
import { env } from '../config/env.js';
import { sendPasswordReset, sendWelcome } from '../services/emailService.js';

const router = Router();

const COOKIE_OPTS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  domain: env.COOKIE_DOMAIN,
};

const ACCESS_COOKIE_OPTS = {
  ...COOKIE_OPTS,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

const REFRESH_COOKIE_OPTS = {
  ...COOKIE_OPTS,
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  path: '/api/auth/refresh', // scope refresh token cookie to this path only
};

// POST /api/auth/register
router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const user = await authService.register(req.body);
    sendWelcome(user).catch(() => {}); // fire-and-forget welcome email
    res.status(201).json({ success: true, data: { user } });
  }),
);

// POST /api/auth/login
router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { user, accessToken, refreshToken } = await authService.login(req.body);

    res
      .cookie('accessToken', accessToken, ACCESS_COOKIE_OPTS)
      .cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTS)
      .json({ success: true, data: { user, accessToken } });
    // accessToken also returned in body for API / mobile clients
  }),
);

// POST /api/auth/refresh
router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    // Accept token from cookie OR body (for API clients)
    const rawToken =
      req.cookies?.refreshToken ?? (validate(refreshSchema)(req, res, () => {}), req.body?.refreshToken);

    if (!rawToken) {
      return res.status(401).json({ success: false, code: 'UNAUTHORIZED', message: 'No refresh token' });
    }

    const { accessToken, refreshToken } = await authService.refreshTokens(rawToken);

    res
      .cookie('accessToken', accessToken, ACCESS_COOKIE_OPTS)
      .cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTS)
      .json({ success: true, data: { accessToken } });
  }),
);

// POST /api/auth/logout
router.post(
  '/logout',
  authenticate,
  asyncHandler(async (req, res) => {
    const rawToken = req.cookies?.refreshToken ?? req.body?.refreshToken;
    await authService.logout(req.user._id, rawToken);

    res
      .clearCookie('accessToken', COOKIE_OPTS)
      .clearCookie('refreshToken', { ...COOKIE_OPTS, path: '/api/auth/refresh' })
      .json({ success: true, message: 'Logged out' });
  }),
);

// GET /api/auth/me
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ success: true, data: { user: req.user } });
  }),
);

// PATCH /api/auth/profile  — update own name / phone
router.patch(
  '/profile',
  authenticate,
  asyncHandler(async (req, res) => {
    const { name, phone } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) throw Err.notFound('User not found');
    if (name !== undefined) user.name = name.trim();
    if (phone !== undefined) user.phone = phone?.trim() ?? '';
    await user.save();
    const populated = user.storeId
      ? await user.populate('storeId', 'name city code')
      : user;
    res.json({ success: true, data: { user: populated } });
  }),
);

// PATCH /api/auth/change-password
router.patch(
  '/change-password',
  authenticate,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      throw Err.badRequest('currentPassword and newPassword are required');
    }
    if (newPassword.length < 6) {
      throw Err.badRequest('New password must be at least 6 characters');
    }
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) throw Err.notFound('User not found');
    const valid = await user.comparePassword(currentPassword);
    if (!valid) throw Err.unauthorized('Current password is incorrect');
    user.passwordHash = await User.hashPassword(newPassword);
    user.refreshTokens = []; // sign out all other sessions
    await user.save();
    res.json({ success: true, message: 'Password changed. Please sign in again.' });
  }),
);

// POST /api/auth/forgot-password
router.post(
  '/forgot-password',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email } = req.body;
    if (!email) throw Err.badRequest('Email is required');

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    // Always return 200 — never reveal whether the email exists
    if (!user || !user.isActive) {
      return res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
    }

    // Generate a secure random token (hex, 32 bytes → 64 chars)
    const rawToken  = crypto.randomBytes(32).toString('hex');
    const hashToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.passwordResetToken   = hashToken;
    user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 min
    await user.save({ validateBeforeSave: false });

    await sendPasswordReset(user, rawToken);

    res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
  }),
);

// POST /api/auth/reset-password
router.post(
  '/reset-password',
  asyncHandler(async (req, res) => {
    const { token, password } = req.body;
    if (!token || !password) throw Err.badRequest('Token and new password are required');
    if (password.length < 6)  throw Err.badRequest('Password must be at least 6 characters');

    const hashToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken:   hashToken,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordHash +passwordResetToken +passwordResetExpires');

    if (!user) throw Err.badRequest('Reset token is invalid or has expired');

    user.passwordHash          = await User.hashPassword(password);
    user.passwordResetToken    = undefined;
    user.passwordResetExpires  = undefined;
    user.refreshTokens         = []; // invalidate all sessions
    await user.save();

    res.json({ success: true, message: 'Password reset successful. Please log in with your new password.' });
  }),
);

export default router;
