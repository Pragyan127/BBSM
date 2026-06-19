/**
 * Phase 1 integration tests — Auth routes
 * Run: npm test
 *
 * Uses an in-memory MongoDB replica set (mongodb-memory-server) so tests
 * are self-contained and fast. No external services needed.
 */
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import app from '../app.js';
import { User } from '../models/User.js';

let replSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const uri = replSet.getUri();
  process.env.MONGO_URI = uri;
  await mongoose.connect(uri);
}, 30_000);

afterAll(async () => {
  await mongoose.disconnect();
  await replSet.stop();
});

afterEach(async () => {
  await User.deleteMany({});
});

// ── register ──────────────────────────────────────────────────────
describe('POST /api/auth/register', () => {
  it('creates a new customer and returns 201', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Hari Shrestha',
      email: 'hari@example.com',
      password: 'Secret123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('hari@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.role).toBe('customer');
  });

  it('rejects duplicate email with 409', async () => {
    const payload = { name: 'Hari', email: 'dup@example.com', password: 'Secret123' };
    await request(app).post('/api/auth/register').send(payload);
    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EMAIL_TAKEN');
  });

  it('rejects weak password with 422', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Hari',
      email: 'hari2@example.com',
      password: 'weak',
    });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('rejects invalid email with 422', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Hari',
      email: 'not-an-email',
      password: 'Secret123',
    });

    expect(res.status).toBe(422);
  });
});

// ── login ─────────────────────────────────────────────────────────
describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Sita Rai',
      email: 'sita@example.com',
      password: 'Secret123',
    });
  });

  it('returns tokens and user on valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sita@example.com', password: 'Secret123' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.passwordHash).toBeUndefined();
    // httpOnly cookie should be set
    const cookies = res.headers['set-cookie'];
    expect(cookies?.some((c) => c.startsWith('accessToken='))).toBe(true);
  });

  it('rejects wrong password with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sita@example.com', password: 'WrongPass99' });

    expect(res.status).toBe(401);
  });

  it('rejects unknown email with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Secret123' });

    expect(res.status).toBe(401);
  });
});

// ── /me ───────────────────────────────────────────────────────────
describe('GET /api/auth/me', () => {
  it('returns user when token is valid', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Ram Bahadur',
      email: 'ram@example.com',
      password: 'Secret123',
    });
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ram@example.com', password: 'Secret123' });

    const { accessToken } = login.body.data;
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('ram@example.com');
  });

  it('returns 401 with no token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 with tampered token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiJ9.tampered.signature');
    expect(res.status).toBe(401);
  });
});

// ── logout ────────────────────────────────────────────────────────
describe('POST /api/auth/logout', () => {
  it('clears cookies and returns success', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Gita Thapa',
      email: 'gita@example.com',
      password: 'Secret123',
    });
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'gita@example.com', password: 'Secret123' });

    const cookies = login.headers['set-cookie'];
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookies);

    expect(res.status).toBe(200);
    // cookies should be cleared (empty value + expired)
    const cleared = res.headers['set-cookie'];
    expect(cleared?.some((c) => c.includes('accessToken=;'))).toBe(true);
  });
});
