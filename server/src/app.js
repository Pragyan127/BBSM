import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
import { logger } from './config/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRouter from './routes/auth.js';
import storesRouter from './routes/stores.js';
import productsRouter from './routes/products.js';
import inventoryRouter from './routes/inventory.js';
import adminRouter from './routes/admin.js';
import ordersRouter from './routes/orders.js';
import paymentsRouter from './routes/payments.js';

const app = express();

// ── Security headers ──────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https://*.openstreetmap.org'],
        connectSrc: [
          "'self'",
          'https://a.khalti.com', 'https://khalti.com',
          'https://epay.esewa.com.np', 'https://rc-epay.esewa.com.np',
          'https://fonepay.com', 'https://dev.fonepay.com',
        ],
        formAction: [
          "'self'",
          'https://rc-epay.esewa.com.np', 'https://epay.esewa.com.np',
          'https://dev.fonepay.com', 'https://fonepay.com',
        ],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
      },
    },
    hsts: env.NODE_ENV === 'production' ? { maxAge: 31_536_000, includeSubDomains: true } : false,
  }),
);

// ── CORS ──────────────────────────────────────────────────────────
// In development: allow ALL localhost origins (any port) automatically.
// In production:  restrict to the explicit CORS_ORIGINS list only.
const allowedOrigins = env.CORS_ORIGINS.split(',').map((o) => o.trim());
const isLocalhost = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

app.use(
  cors({
    origin: (origin, cb) => {
      // No origin = server-to-server / curl — always allow
      if (!origin) return cb(null, true);
      // Localhost on any port → always allow in dev
      if (env.NODE_ENV !== 'production' && isLocalhost(origin)) return cb(null, true);
      // Explicit whitelist (covers production domains)
      if (allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true, // required for cookies
  }),
);

// ── Body parsers ──────────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());

// ── Request logging ───────────────────────────────────────────────
app.use((req, _res, next) => {
  logger.debug({ method: req.method, url: req.url }, 'Incoming request');
  next();
});

// ── Health check ──────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Static file serving (uploaded images) ────────────────────────
const uploadDir = path.resolve(__dirname, '..', '..', env.UPLOAD_DIR ?? 'uploads');
app.use('/uploads', express.static(uploadDir));

// ── API routes ────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/stores', storesRouter);
app.use('/api/products', productsRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/admin', adminRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/payments', paymentsRouter);

// 404 handler — must come after all routes
app.use((req, res) => {
  res.status(404).json({ success: false, code: 'NOT_FOUND', message: `Route ${req.method} ${req.url} not found` });
});

// Global error handler — must be last and have 4 params
app.use(errorHandler);

export default app;
