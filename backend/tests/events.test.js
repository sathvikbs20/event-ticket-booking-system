import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { createTestDb } from './helpers/testDb.js';

const TEST_SECRET = 'test-jwt-secret';

function futureIso(daysFromNow) {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo) {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

function seedUserAndToken(db, { name, email, role }) {
  const now = new Date().toISOString();
  const res = db
    .prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(name, email, 'hashed-placeholder', role, now);
  const id = Number(res.lastInsertRowid);
  const token = jwt.sign({ sub: id, email, role }, TEST_SECRET, { expiresIn: '1h' });
  return { id, token };
}

describe('Events API (/api/events)', () => {
  let db;
  let cleanup;
  let app;
  let adminToken;
  let userToken;

  beforeEach(() => {
    ({ db, cleanup } = createTestDb());
    app = createApp({ db, jwtSecret: TEST_SECRET });
    adminToken = seedUserAndToken(db, {
      name: 'Admin User',
      email: 'admin@test.com',
      role: 'admin',
    }).token;
    userToken = seedUserAndToken(db, {
      name: 'Regular User',
      email: 'user@test.com',
      role: 'user',
    }).token;
  });

  afterEach(() => {
    cleanup();
  });

  describe('POST /api/events (Admin only)', () => {
    const validPayload = {
      eventCode: 'CONF-2026-01',
      name: 'Global Tech Summit',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: futureIso(10),
      ticketPrice: 99.5,
      seatsAvailable: 150,
    };

    it('creates an event when requested by an admin', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validPayload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CONF-2026-01',
        name: 'Global Tech Summit',
        venue: 'Convention Center',
        category: 'conference',
        ticketPrice: 99.5,
        seatsAvailable: 150,
      });
      expect(res.body.event.id).toBeTypeOf('number');
    });

    it('rejects unauthenticated requests with 401 and regular users with 403', async () => {
      const noAuth = await request(app).post('/api/events').send(validPayload);
      expect(noAuth.status).toBe(401);

      const nonAdmin = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(validPayload);
      expect(nonAdmin.status).toBe(403);
    });

    it('rejects duplicate event codes (case-insensitive) with 409', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validPayload);

      const dup = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validPayload, eventCode: 'conf-2026-01', name: 'Another Event' });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/code/i);
    });

    it('rejects invalid price, negative/decimal seats, or invalid date with 400', async () => {
      const badSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validPayload, seatsAvailable: -5 });
      expect(badSeats.status).toBe(400);

      const decimalSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validPayload, seatsAvailable: 12.5 });
      expect(decimalSeats.status).toBe(400);

      const badPrice = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validPayload, ticketPrice: -10 });
      expect(badPrice.status).toBe(400);

      const badDate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validPayload, dateTime: 'not-a-date' });
      expect(badDate.status).toBe(400);
    });
  });

  describe('GET /api/events and GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          eventCode: 'CON-101',
          name: 'Neon Synth Concert',
          venue: 'Arena One',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 100,
        },
        {
          eventCode: 'SPR-202',
          name: 'City Championship Final',
          venue: 'Grand Stadium',
          category: 'sports',
          dateTime: futureIso(15),
          ticketPrice: 120,
          seatsAvailable: 500,
        },
        {
          eventCode: 'THT-303',
          name: 'Hamlet Live',
          venue: 'Royal Theatre',
          category: 'theatre',
          dateTime: futureIso(25),
          ticketPrice: 75,
          seatsAvailable: 40,
        },
        {
          eventCode: 'OLD-001',
          name: 'Past Jazz Night',
          venue: 'Blue Note',
          category: 'concert',
          dateTime: pastIso(3),
          ticketPrice: 30,
          seatsAvailable: 20,
        },
      ];

      for (const ev of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(ev);
      }
    });

    it('lists only upcoming events ordered by dateTime ascending', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(3);
      expect(res.body.events.map((e) => e.eventCode)).toEqual([
        'CON-101',
        'SPR-202',
        'THT-303',
      ]);
    });

    it('filters events by name, venue, category, date range, and price range', async () => {
      const byCategory = await request(app)
        .get('/api/events/search?category=sports')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('SPR-202');

      const byVenue = await request(app)
        .get('/api/events/search?venue=royal')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('THT-303');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=60&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('THT-303');

      const byDateRange = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(futureIso(10))}&endDate=${encodeURIComponent(futureIso(20))}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.events).toHaveLength(1);
      expect(byDateRange.body.events[0].eventCode).toBe('SPR-202');

      const byName = await request(app)
        .get('/api/events/search?name=synth')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('CON-101');
    });
  });

  describe('PUT /api/events/:id, DELETE /api/events/:id, and POST /api/events/:id/add-seats', () => {
    let eventId;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-100',
          name: 'Initial Event',
          venue: 'Main Hall',
          category: 'conference',
          dateTime: futureIso(7),
          ticketPrice: 40,
          seatsAvailable: 25,
        });
      eventId = res.body.event.id;
    });

    it('updates event details for admin while keeping unique eventCode constraint', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-200',
          name: 'Second Event',
          venue: 'Side Hall',
          category: 'conference',
          dateTime: futureIso(9),
          ticketPrice: 55,
          seatsAvailable: 30,
        });

      // Updating with a code used by another event should fail with 409
      const conflict = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-200' });
      expect(conflict.status).toBe(409);

      // Updating own fields (including keeping same eventCode) succeeds
      const ok = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-100', name: 'Updated Event', ticketPrice: 60 });
      expect(ok.status).toBe(200);
      expect(ok.body.event.name).toBe('Updated Event');
      expect(ok.body.event.ticketPrice).toBe(60);
    });

    it('adds seats for admin and rejects invalid seat counts or non-admins', async () => {
      const nonAdmin = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(nonAdmin.status).toBe(403);

      const invalid = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(invalid.status).toBe(400);

      const added = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(added.status).toBe(200);
      expect(added.body.event.seatsAvailable).toBe(75);
    });

    it('deletes an event when requested by an admin', async () => {
      const nonAdmin = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(nonAdmin.status).toBe(403);

      const del = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(del.status).toBe(200);

      const delAgain = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delAgain.status).toBe(404);
    });
  });
});
