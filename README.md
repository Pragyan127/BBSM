# 🛒 BBSM — Bhat-Bhateni Supermarket Platform

> A full-stack **MERN** grocery delivery platform for Nepal's largest supermarket chain.
> Customers browse real-time stock, pay with eSewa / Khalti / FonePay, and track their orders.
> Store managers run inventory, fulfilment, and a live POS terminal — all in one dashboard.

---

## MERN Stack

| Letter | Technology | Role |
|--------|-----------|------|
| **M** | MongoDB 7 (replica set) | Primary database — stores, products, orders, inventory |
| **E** | Express 4 + Node.js ≥ 20 | REST API, auth, payment gateway integration |
| **R** | React 18 + Vite + Tailwind CSS | Customer storefront & manager dashboard |
| **N** | Node.js ≥ 20 | Runtime for the Express server |

**Additional layers:** Socket.io (real-time stock), Redis 7 (Socket.io adapter), JWT (auth), Nodemailer (email), Multer (image uploads), Leaflet (store map).

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Project Structure](#2-project-structure)
3. [Option A — Run locally (no Docker)](#3-option-a--run-locally-no-docker)
4. [Option B — Run with Docker Compose](#4-option-b--run-with-docker-compose)
5. [Environment Variables](#5-environment-variables)
6. [Seed the Database](#6-seed-the-database)
7. [Default Login Credentials](#7-default-login-credentials)
8. [Pages & Routes](#8-pages--routes)
9. [API Reference](#9-api-reference)
10. [Email (Nodemailer)](#10-email-nodemailer)
11. [Payment Gateways (Sandbox)](#11-payment-gateways-sandbox)
12. [npm Scripts](#12-npm-scripts)
13. [Troubleshooting](#13-troubleshooting)

---

## 1. Prerequisites

| Tool | Minimum version | Check |
|------|----------------|-------|
| Node.js | 20 | `node --version` |
| npm | 10 | `npm --version` |
| MongoDB | 7 | `mongod --version` |
| Docker + Compose | any | `docker --version` *(Option B only)* |

> **MongoDB must run as a replica set.** The stock-reservation system uses multi-document transactions, which MongoDB requires a replica set for — even in development.

---

## 2. Project Structure

```
BBSM-Platform/
├── client/                      # ── React frontend (Vite)
│   ├── src/
│   │   ├── components/          # Header, ProductCard, CategoryStrip, …
│   │   ├── context/             # AuthContext, CartContext, StoreContext, StockPatchContext
│   │   ├── hooks/               # useProducts, useSocket
│   │   ├── lib/api.js           # Axios instance — auto-refresh on 401
│   │   └── pages/
│   │       ├── StorefrontPage   # Home — hero, category sections, search
│   │       ├── CartPage         # Cart + checkout + payment method selection
│   │       ├── OrdersPage       # Order history + retry payment
│   │       ├── PaymentPage      # eSewa / Khalti / FonePay callback handler
│   │       ├── ProductDetailPage
│   │       ├── LoginPage        # Includes "Forgot password?" link
│   │       ├── ForgotPasswordPage
│   │       ├── ResetPasswordPage
│   │       └── manager/
│   │           ├── DashboardPage
│   │           ├── OrdersPage
│   │           ├── InventoryPage
│   │           ├── MovementsPage
│   │           └── ProductsPage # Full CRUD + image upload
│   └── vite.config.js           # Proxies /api → localhost:4000
│
├── server/                      # ── Express API
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js            # Mongoose connection
│   │   │   ├── env.js           # Zod-validated env vars
│   │   │   ├── email.js         # Nodemailer transport
│   │   │   └── socket.js        # Socket.io + Redis adapter
│   │   ├── jobs/
│   │   │   └── expireReservations.js  # Cron — releases stale stock every 5 min
│   │   ├── middleware/
│   │   │   ├── authenticate.js  # JWT verify
│   │   │   ├── authorize.js     # Role-based access control
│   │   │   ├── upload.js        # Multer image upload
│   │   │   └── errorHandler.js  # Global error → JSON response
│   │   ├── models/              # Mongoose: User, Store, Product, Inventory,
│   │   │   …                    #           Reservation, Order, StockMovement
│   │   ├── routes/              # auth, stores, products, inventory,
│   │   │   …                    # orders, payments, admin
│   │   ├── services/
│   │   │   ├── authService.js   # Register, login, token rotation
│   │   │   └── emailService.js  # Welcome, order confirm, status update, reset
│   │   └── server.js            # HTTP server entry point — port 4000
│   └── .env.example             # Copy this to .env
│
├── docker-compose.yml           # MongoDB RS (3-node) + Redis + server + client
└── README.md
```

---

## 3. Option A — Run Locally (no Docker)

Follow these steps in order. You need **three terminal tabs** total.

### Step 1 — Start MongoDB as a replica set

```bash
# macOS (Homebrew)
brew services stop mongodb-community        # stop any plain-mode instance

mongod --replSet rs0 \
       --dbpath /usr/local/var/mongodb \
       --port 27017 \
       --fork \
       --logpath /tmp/mongod.log

# First time only — initialise the replica set
mongosh --eval "rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: 'localhost:27017' }] })"
```

Verify it worked:

```bash
mongosh --eval "rs.status().myState"   # should print 1 (PRIMARY)
```

### Step 2 — Configure environment variables

```bash
cd BBSM-Platform/server
cp .env.example .env        # Windows: copy .env.example .env
```

Open `server/.env` and set these **required** values:

```env
NODE_ENV=development
PORT=4000
MONGO_URI=mongodb://localhost:27017/bbsm?replicaSet=rs0

# Generate secrets:  openssl rand -hex 32
JWT_SECRET=<paste 64-char hex here>
JWT_REFRESH_SECRET=<paste another 64-char hex here>

CLIENT_URL=http://localhost:5173
CORS_ORIGINS=http://localhost:5173,http://localhost:5174,http://localhost:4000
```

Everything else (email, payments, Redis) has safe defaults and works without changes in dev.

### Step 3 — Start the backend (Terminal 1)

```bash
cd BBSM-Platform/server
npm install
npm run dev
```

You should see:

```
INFO  MongoDB connected
INFO  Socket.io initialized
INFO  Reservation expiry job scheduled (every 5 min)
INFO  BBSM server listening  port=4000
```

### Step 4 — Start the frontend (Terminal 2)

```bash
cd BBSM-Platform/client
npm install
npm run dev
```

You should see:

```
  VITE v5.x  ready in 300ms
  ➜  Local:   http://localhost:5173/
```

> Vite automatically proxies every `/api/*` request to `http://localhost:4000` — no CORS configuration needed.

### Step 5 — Seed the database (Terminal 3, run once)

```bash
cd BBSM-Platform/server
node src/scripts/seed.js
```

This inserts 29 store locations, hundreds of products across 10 categories, inventory records, and an admin account.

### ✅ Done — open the app

| URL | What you see |
|-----|-------------|
| http://localhost:5173 | Customer storefront |
| http://localhost:5173/login | Sign in |
| http://localhost:5173/manager | Manager dashboard (after manager/admin login) |
| http://localhost:4000/health | API health check |

---

## 4. Option B — Run with Docker Compose

One command starts everything: MongoDB 3-node replica set, Redis, Express API, and the Vite dev server.

### Step 1 — Copy and configure the env file

```bash
cd BBSM-Platform
cp .env.example .env        # root-level — read by docker-compose
```

Edit `.env` and fill in `JWT_SECRET` and `JWT_REFRESH_SECRET` (generate with `openssl rand -hex 32`).

### Step 2 — Build and start all services

```bash
docker compose up -d --build
```

Wait ~30 seconds for MongoDB to elect a primary. Check progress:

```bash
docker compose logs -f mongo-init
```

### Step 3 — Seed the database

```bash
docker compose exec server node src/scripts/seed.js
```

### Step 4 — Open the app

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:4000 |
| MongoDB primary | localhost:27017 |
| Redis | localhost:6379 |

### Useful Docker commands

```bash
docker compose logs -f server       # stream server logs
docker compose restart server       # restart API after .env changes
docker compose down                 # stop everything, keep data
docker compose down -v              # stop and wipe all volumes (fresh start)
```

---

## 5. Environment Variables

All variables live in `server/.env`. Items marked **Required** will crash the server on startup if missing.

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | ✅ | `development` | `development` \| `production` |
| `PORT` | ✅ | `4000` | Express port |
| `MONGO_URI` | ✅ | — | MongoDB replica set connection string |
| `JWT_SECRET` | ✅ | — | 32+ char secret for access tokens |
| `JWT_EXPIRES_IN` | | `7d` | Access token TTL |
| `JWT_REFRESH_SECRET` | ✅ | — | 32+ char secret for refresh tokens |
| `JWT_REFRESH_EXPIRES_IN` | | `30d` | Refresh token TTL |
| `COOKIE_DOMAIN` | | `localhost` | Cookie domain |
| `CLIENT_URL` | ✅ | `http://localhost:5173` | Frontend URL — used in email links & payment callbacks |
| `CORS_ORIGINS` | ✅ | `http://localhost:5173` | Comma-separated allowed origins |
| `REDIS_URL` | | — | Redis URL — enables Socket.io multi-process adapter when set |
| `ESEWA_MERCHANT_ID` | | `EPAYTEST` | eSewa merchant code |
| `ESEWA_SECRET_KEY` | | `8gBm/:&EnhH.1/q` | eSewa HMAC secret (test key pre-filled) |
| `KHALTI_SECRET_KEY` | | test key | Khalti secret key |
| `FONEPAY_MERCHANT_CODE` | | `TEST_BBSM` | FonePay merchant code |
| `FONEPAY_SECRET_KEY` | | test key | FonePay HMAC secret |
| `SMTP_HOST` | | — | SMTP server hostname (blank = Ethereal in dev) |
| `SMTP_PORT` | | `587` | SMTP port |
| `SMTP_USER` | | — | SMTP username |
| `SMTP_PASS` | | — | SMTP password |
| `EMAIL_FROM` | | `noreply@bbsm.com.np` | Sender address |
| `UPLOAD_DIR` | | `uploads` | Directory for uploaded product images |
| `MAX_FILE_SIZE_MB` | | `5` | Max image upload size |
| `LOG_LEVEL` | | `debug` | Pino log level |

> **Never commit `.env`** — it is listed in `.gitignore`.
>
> Generate secrets with: `openssl rand -hex 32`

---

## 6. Seed the Database

```bash
# From the server/ directory
node src/scripts/seed.js
```

The seed script creates:

- **29 Bhat-Bhateni stores** across Nepal with GPS coordinates and delivery zones
- **Products** across 10 categories with prices, MRP, emojis, and SKUs
- **Inventory records** for every product × store combination
- **Admin user** (`admin@bbsm.com.np` / `admin123`)

Run it once on a fresh database. Re-running is safe — it skips records that already exist.

---

## 7. Default Login Credentials

| Role | Email | Password | Access |
|------|-------|----------|--------|
| Admin | `admin@bbsm.com.np` | `admin123` | Full platform access + employee management |
| Customer | `pragyan@gmail.com` | `pragyan123` | Storefront, cart, orders |

Register new customers at `/register`. Any `localhost` origin is allowed in development — no CORS changes needed.

**Forgot your password?** Click **"Forgot password?"** on the login page — a reset link will be sent to your email (preview URL printed in server logs during development).

---

## 8. Pages & Routes

### Customer

| Route | Page |
|-------|------|
| `/` | Storefront — hero, category sections, live stock |
| `/search` | Full-text product search |
| `/product/:id` | Product detail + add to cart |
| `/cart` | Cart review → checkout → payment |
| `/orders` | Order history + real-time status |
| `/payment/esewa` | eSewa payment callback |
| `/payment/khalti` | Khalti payment callback |
| `/payment/fonepay` | FonePay payment callback |
| `/stores` | Interactive store map (Leaflet) |
| `/profile` | Account details + change password |
| `/forgot-password` | Request password reset email |
| `/reset-password?token=…` | Set new password |

### Manager / Admin

| Route | Page |
|-------|------|
| `/manager` | Dashboard — revenue, KPIs, recent orders |
| `/manager/orders` | All store orders + status updates |
| `/manager/inventory` | Stock levels + low-stock alerts |
| `/manager/movements` | Stock movement history |
| `/manager/products` | Product CRUD + image upload |
| `/pos` | Point-of-sale terminal |
| `/admin/employees` | User management (admin only) |

---

## 9. API Reference

Base URL: `http://localhost:4000/api`

### Auth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | — | Create account |
| POST | `/auth/login` | — | Login → access token + refresh cookie |
| POST | `/auth/refresh` | — | Rotate refresh token |
| POST | `/auth/logout` | ✅ | Invalidate current session |
| GET | `/auth/me` | ✅ | Current user profile |
| PATCH | `/auth/profile` | ✅ | Update name / phone |
| PATCH | `/auth/change-password` | ✅ | Change password (requires current password) |
| POST | `/auth/forgot-password` | — | Send password reset email |
| POST | `/auth/reset-password` | — | Set new password with token |

### Stores & Products

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/stores?lat=&lng=` | — | Nearby stores with distance |
| GET | `/products?storeId=&category=&search=` | — | Product listing with live stock |
| GET | `/products/:id?storeId=` | — | Product detail + related products |
| POST | `/products` | Manager+ | Create product |
| PATCH | `/products/:id` | Manager+ | Update product |
| DELETE | `/products/:id` | Admin | Soft-delete product |
| POST | `/products/:id/image` | Manager+ | Upload product image |

### Orders & Payments

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/orders` | ✅ | Place order (reserves stock atomically) |
| GET | `/orders` | ✅ | Customer's order history |
| GET | `/orders/:id` | ✅ | Single order detail |
| POST | `/orders/:id/cancel` | ✅ | Cancel pending order |
| PATCH | `/orders/:id/status` | Cashier+ | Update order status |
| POST | `/payments/esewa/initiate` | ✅ | Get signed eSewa form fields |
| GET | `/payments/esewa/verify` | — | eSewa callback |
| POST | `/payments/khalti/initiate` | ✅ | Get Khalti payment URL |
| GET | `/payments/khalti/verify` | — | Khalti callback |
| POST | `/payments/fonepay/initiate` | ✅ | Get signed FonePay form fields |
| GET | `/payments/fonepay/verify` | — | FonePay callback |

### Inventory & Admin

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/inventory?storeId=` | Manager+ | Stock levels |
| PATCH | `/inventory/:id` | Manager+ | Adjust stock |
| GET | `/admin/analytics` | Manager+ | Revenue, order counts, top products |
| GET | `/admin/users` | Admin | User list |
| PATCH | `/admin/users/:id` | Admin | Update user role / status |

> **Health check:** `GET /health` → `{ "status": "ok", "timestamp": "…" }`

---

## 10. Email (Nodemailer)

### Development (default — zero config)

In development, the server automatically creates a free **Ethereal** test account and prints a preview URL in the logs after every email:

```
INFO  Email sent (Ethereal preview)  previewUrl=https://ethereal.email/message/…
```

Open that URL in your browser to see the full rendered email. No SMTP credentials needed.

### Production

Set these in `server/.env`:

```env
SMTP_HOST=smtp.resend.com      # or smtp.sendgrid.net / smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
EMAIL_FROM=orders@yourdomain.com
```

### Emails sent automatically

| Trigger | Email |
|---------|-------|
| User registers | Welcome email |
| Order placed | Order confirmation with item table + total |
| Order status changes | Status update (confirmed / packed / shipped / delivered) |
| Forgot password | Reset link (expires in 30 minutes) |

---

## 11. Payment Gateways (Sandbox)

All three gateways use **test/sandbox** endpoints by default. No real money is charged.

### eSewa

| Field | Value |
|-------|-------|
| Merchant code | `EPAYTEST` |
| Test phone | `9806800001` |
| MPIN | `1122` |
| Token | `123456` |
| Sandbox URL | `https://rc-epay.esewa.com.np` |

### Khalti

| Field | Value |
|-------|-------|
| Test phone | `9800000001` |
| MPIN | `1111` |
| OTP | `987654` |
| Sandbox URL | `https://a.khalti.com` |

### FonePay

| Field | Value |
|-------|-------|
| Sandbox URL | `https://dev.fonepay.com` |
| Credentials | Provided in FonePay merchant sandbox docs |

---

## 12. npm Scripts

### Backend — run from `server/`

```bash
npm run dev          # Start with node --watch (hot-restart on save)
npm start            # Start without watch (production)
npm test             # Run Jest test suite
npm run lint         # ESLint
npm run format       # Prettier
```

### Frontend — run from `client/`

```bash
npm run dev          # Vite dev server → http://localhost:5173
npm run build        # Production build → dist/
npm run preview      # Preview the production build locally
```

---

## 13. Troubleshooting

### Port already in use

```bash
lsof -ti:4000 | xargs kill -9    # free port 4000 (API)
lsof -ti:5173 | xargs kill -9    # free port 5173 (frontend)
```

### MongoDB transaction error — `Transaction numbers are only allowed on a replica set member`

MongoDB is running without `--replSet`. Stop it and restart with the replica-set flag:

```bash
brew services stop mongodb-community
mongod --replSet rs0 --dbpath /usr/local/var/mongodb --port 27017 --fork --logpath /tmp/mongod.log
mongosh --eval "rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: 'localhost:27017' }] })"
```

### `.env` changes not taking effect

`node --watch` does **not** reload `.env` on file change. After editing `.env`, stop the server with `Ctrl+C` and restart:

```bash
npm run dev
```

### Vite starts on port 5174 instead of 5173

Port 5173 is already taken. Update `server/.env` to match the actual port Vite chose:

```env
CLIENT_URL=http://localhost:5174
CORS_ORIGINS=http://localhost:5173,http://localhost:5174,http://localhost:4000
```

Restart the server after saving.

### Login / register returns CORS error

In development every `localhost` origin is automatically allowed — CORS should never block local requests. If it does, confirm the server started successfully (`curl http://localhost:4000/health`) and that `CORS_ORIGINS` includes your frontend URL.

### "Cannot connect to MongoDB"

```bash
pgrep -l mongod                          # check mongod is running
mongosh --eval "rs.status().myState"     # should return 1 (PRIMARY)
```

### Emails not arriving in dev

Look for the Ethereal preview URL in the server logs:

```
INFO  Email sent (Ethereal preview)  previewUrl=https://ethereal.email/message/…
```

If the line doesn't appear, the email call failed silently — check `LOG_LEVEL=debug` is set and review error logs.
