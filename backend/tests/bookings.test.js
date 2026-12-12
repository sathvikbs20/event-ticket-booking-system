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

describe('Bookings API (/api/events/:id/book & /api/bookings)', () => {
  let db;
  let cleanup;
  let app;
  let adminToken;
  let alice;
  let bob;
  let upcomingEvent;
  let pastEvent;

  beforeEach(async () => {
    ({ db, cleanup } = createTestDb());
    app = createApp({ db, jwtSecret: TEST_SECRET });

    adminToken = seedUserAndToken(db, {
      name: 'Admin',
      email: 'admin@test.com',
      role: 'admin',
    }).token;

    alice = seedUserAndToken(db, {
      name: 'Alice',
      email: 'alice@test.com',
      role: 'user',
    });

    bob = seedUserAndToken(db, {
      name: 'Bob',
      email: 'bob@test.com',
      role: 'user',
    });

    const ev1 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'LIVE-500',
        name: 'Summer Rock Festival',
        venue: 'Open Air Park',
        category: 'concert',
        dateTime: futureIso(10),
        ticketPrice: 45.5,
        seatsAvailable: 10,
      });
    upcomingEvent = ev1.body.event;

    const ev2 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-100',
        name: 'Yesterday Show',
        venue: 'Old Hall',
        category: 'theatre',
        dateTime: pastIso(1),
        ticketPrice: 25,
        seatsAvailable: 50,
      });
    pastEvent = ev2.body.event;
  });

  afterEach(() => {
    cleanup();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, stores confirmed status, and reduces seatsAvailable', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${alice.token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        userId: alice.id,
        eventId: upcomingEvent.id,
        tickets: 3,
        totalPrice: 136.5,
        status: 'confirmed',
      });
      expect(res.body.booking.bookedAt).toBeTypeOf('string');

      // Verify seatsAvailable decreased from 10 to 7
      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${alice.token}`);
      const updated = eventsRes.body.events.find((e) => e.id === upcomingEvent.id);
      expect(updated.seatsAvailable).toBe(7);
    });

    it('preserves totalPrice snapshot even if the event ticketPrice changes later', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${alice.token}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking.totalPrice).toBe(91);

      await request(app)
        .put(`/api/events/${upcomingEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 100 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${alice.token}`);
      expect(myBookings.body.bookings[0].totalPrice).toBe(91);
    });

    it('rejects invalid ticket counts (0, negative, decimal, > available) without altering seatsAvailable', async () => {
      const invalidCounts = [0, -2, 1.5, '2', 11];
      for (const tickets of invalidCounts) {
        const res = await request(app)
          .post(`/api/events/${upcomingEvent.id}/book`)
          .set('Authorization', `Bearer ${alice.token}`)
          .send({ tickets });
        expect(res.status).toBe(400);
        expect(res.body.error).toBeTypeOf('string');
      }

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${alice.token}`);
      const unchanged = eventsRes.body.events.find((e) => e.id === upcomingEvent.id);
      expect(unchanged.seatsAvailable).toBe(10);
    });

    it('rejects booking a past event with 400', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${alice.token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past/i);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${alice.token}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${bob.token}`)
        .send({ tickets: 4 });

      const aliceRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${alice.token}`);

      expect(aliceRes.status).toBe(200);
      expect(aliceRes.body.bookings).toHaveLength(1);
      expect(aliceRes.body.bookings[0]).toMatchObject({
        userId: alice.id,
        tickets: 2,
        status: 'confirmed',
        event: {
          eventCode: 'LIVE-500',
          name: 'Summer Rock Festival',
        },
      });
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    let bookingId;

    beforeEach(async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${alice.token}`)
        .send({ tickets: 4 });
      bookingId = res.body.booking.id;
    });

    it('cancels the booking, restores seatsAvailable, and rejects cancelling twice', async () => {
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${alice.token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${alice.token}`);
      const restored = eventsRes.body.events.find((e) => e.id === upcomingEvent.id);
      expect(restored.seatsAvailable).toBe(10);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${alice.token}`);
      expect(secondCancel.status).toBe(400);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);
    });

    it('prevents another user from cancelling someone else booking with 403', async () => {
      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${bob.token}`);

      expect(res.status).toBe(403);
    });

    it('prevents cancelling a booking after the event has started', async () => {
      // Simulate time passing by moving event dateTime into the past via SQL update
      db.prepare('UPDATE events SET date_time = ? WHERE id = ?').run(pastIso(1), upcomingEvent.id);

      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${alice.token}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/started|past/i);
    });
  });
});
