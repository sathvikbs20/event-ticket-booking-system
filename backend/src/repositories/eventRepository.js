/**
 * Maps a raw SQLite event row to the API camelCase representation.
 * @param {object | undefined} row
 */
export function toEventModel(row) {
  if (!row) return null;
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Data-access layer for events stored in SQLite.
 */
export class EventRepository {
  /**
   * @param {import('node:sqlite').DatabaseSync} db
   */
  constructor(db) {
    this.db = db;
  }

  findById(id) {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id);
    return toEventModel(row);
  }

  findByCode(eventCode) {
    const row = this.db.prepare('SELECT * FROM events WHERE event_code = ?').get(eventCode);
    return toEventModel(row);
  }

  create({ eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable }) {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(
        `INSERT INTO events (
          event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable, now, now);

    return this.findById(Number(result.lastInsertRowid));
  }

  findAll({ nowIso, includePast = false }) {
    if (includePast) {
      const rows = this.db.prepare('SELECT * FROM events ORDER BY date_time ASC').all();
      return rows.map(toEventModel);
    }

    const rows = this.db
      .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
      .all(nowIso);
    return rows.map(toEventModel);
  }

  /**
   * Queries events matching optional search and range filters.
   */
  search({
    q,
    name,
    venue,
    category,
    startDate,
    endDate,
    minPrice,
    maxPrice,
    nowIso,
    includePast = false,
  }) {
    const conditions = [];
    const params = [];

    if (!includePast) {
      conditions.push('date_time > ?');
      params.push(nowIso);
    }

    if (q) {
      conditions.push('(LOWER(name) LIKE ? OR LOWER(venue) LIKE ? OR LOWER(event_code) LIKE ?)');
      const term = `%${q.toLowerCase()}%`;
      params.push(term, term, term);
    }

    if (name) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${name.toLowerCase()}%`);
    }

    if (venue) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${venue.toLowerCase()}%`);
    }

    if (category) {
      conditions.push('LOWER(category) = ?');
      params.push(category.toLowerCase());
    }

    if (startDate) {
      conditions.push('date_time >= ?');
      params.push(startDate);
    }

    if (endDate) {
      conditions.push('date_time <= ?');
      params.push(endDate);
    }

    if (minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(minPrice);
    }

    if (maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${whereClause} ORDER BY date_time ASC`)
      .all(...params);

    return rows.map(toEventModel);
  }

  update(id, fields) {
    const columnMap = {
      eventCode: 'event_code',
      name: 'name',
      venue: 'venue',
      category: 'category',
      dateTime: 'date_time',
      ticketPrice: 'ticket_price',
      seatsAvailable: 'seats_available',
    };

    const updates = [];
    const params = [];

    for (const [key, column] of Object.entries(columnMap)) {
      if (fields[key] !== undefined) {
        updates.push(`${column} = ?`);
        params.push(fields[key]);
      }
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    updates.push('updated_at = ?');
    params.push(new Date().toISOString(), id);

    this.db
      .prepare(`UPDATE events SET ${updates.join(', ')} WHERE id = ?`)
      .run(...params);

    return this.findById(id);
  }

  addSeats(id, seats) {
    const now = new Date().toISOString();
    this.db
      .prepare(
        'UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?'
      )
      .run(seats, now, id);

    return this.findById(id);
  }

  deleteById(id) {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }
}
