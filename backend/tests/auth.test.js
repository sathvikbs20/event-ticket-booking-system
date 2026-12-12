import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createTestDb } from './helpers/testDb.js';

describe('Authentication API (/api/auth)', () => {
  let db;
  let cleanup;
  let app;

  beforeEach(() => {
    ({ db, cleanup } = createTestDb());
    app = createApp({ db, jwtSecret: 'test-jwt-secret' });
  });

  afterEach(() => {
    cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token without password hash', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'alice@example.com',
          password: 'password123',
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user',
      });
      expect(res.body.user.id).toBeTypeOf('number');
      expect(res.body.user.password_hash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('rejects duplicate email registration (case-insensitive) with 409', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'password123',
        });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Two',
          email: 'ALICE@example.com',
          password: 'password456',
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already/i);
    });

    it('rejects missing name, invalid email, or short password with 400', async () => {
      const badEmail = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'not-an-email', password: 'password123' });
      expect(badEmail.status).toBe(400);

      const shortPass = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'bob@example.com', password: '123' });
      expect(shortPass.status).toBe(400);

      const missingName = await request(app)
        .post('/api/auth/register')
        .send({ name: '   ', email: 'bob@example.com', password: 'password123' });
      expect(missingName.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Charlie',
        email: 'charlie@example.com',
        password: 'secret123',
      });
    });

    it('logs in an existing user and returns a valid JWT token', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'charlie@example.com',
        password: 'secret123',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Charlie',
        email: 'charlie@example.com',
        role: 'user',
      });
    });

    it('rejects invalid password or unknown email with 401', async () => {
      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'charlie@example.com',
        password: 'wrongpassword',
      });
      expect(wrongPass.status).toBe(401);

      const unknownUser = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'secret123',
      });
      expect(unknownUser.status).toBe(401);
    });

    it('rejects missing email or password with 400', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'charlie@example.com',
      });
      expect(res.status).toBe(400);
    });
  });

  describe('JWT Protection (GET /api/auth/me)', () => {
    it('rejects requests without a Bearer token with 401', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('rejects invalid or tampered tokens with 401', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(res.status).toBe(401);
    });

    it('returns the authenticated user profile when given a valid token', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Dana',
        email: 'dana@example.com',
        password: 'password123',
      });

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registerRes.body.token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.user).toMatchObject({
        name: 'Dana',
        email: 'dana@example.com',
        role: 'user',
      });
    });
  });
});
