import { runInTransaction } from '../db/database.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Maps a joined SQLite booking + event row to the API camelCase structure.
 * @param {object | undefined} row
 */
function toBookingModel(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status,
    event: {
      id: row.event_id,
      eventCode: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      category: row.event_category,
      dateTime: row.event_date_time,
      ticketPrice: row.event_ticket_price,
    },
  };
}

const BOOKING_JOIN_SELECT = `
  SELECT
    b.id,
    b.user_id,
    b.event_id,
    b.tickets,
    b.total_price,
    b.booked_at,
    b.status,
    e.event_code,
    e.name AS event_name,
    e.venue AS event_venue,
    e.category AS event_category,
    e.date_time AS event_date_time,
    e.ticket_price AS event_ticket_price
  FROM bookings b
  INNER JOIN events e ON e.id = b.event_id
`;

/**
 * Data-access layer for ticket bookings with atomic seat transactions.
 */
export class BookingRepository {
  /**
   * @param {import('node:sqlite').DatabaseSync} db
   */
  constructor(db) {
    this.db = db;
  }

  findById(id) {
    const row = this.db.prepare(`${BOOKING_JOIN_SELECT} WHERE b.id = ?`).get(id);
    return toBookingModel(row);
  }

  findByUserId(userId) {
    const rows = this.db
      .prepare(`${BOOKING_JOIN_SELECT} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`)
      .all(userId);
    return rows.map(toBookingModel);
  }

  /**
   * Atomically decrements event seats and records a confirmed booking.
   */
  createBooking({ userId, eventId, tickets, totalPrice, nowIso }) {
    return runInTransaction(this.db, () => {
      const updateResult = this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available - ?, updated_at = ?
           WHERE id = ? AND seats_available >= ?`
        )
        .run(tickets, nowIso, eventId, tickets);

      if (updateResult.changes === 0) {
        throw new AppError('Not enough seats available for this event', 400);
      }

      const insertResult = this.db
        .prepare(
          `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
           VALUES (?, ?, ?, ?, ?, 'confirmed')`
        )
        .run(userId, eventId, tickets, totalPrice, nowIso);

      return this.findById(Number(insertResult.lastInsertRowid));
    });
  }

  /**
   * Atomically marks a booking cancelled and returns its tickets to the event.
   */
  cancelBooking({ bookingId, eventId, tickets, nowIso }) {
    return runInTransaction(this.db, () => {
      const cancelResult = this.db
        .prepare(
          `UPDATE bookings
           SET status = 'cancelled'
           WHERE id = ? AND status = 'confirmed'`
        )
        .run(bookingId);

      if (cancelResult.changes === 0) {
        throw new AppError('Booking is already cancelled', 400);
      }

      this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available + ?, updated_at = ?
           WHERE id = ?`
        )
        .run(tickets, nowIso, eventId);

      return this.findById(bookingId);
    });
  }
}
