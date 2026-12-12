import { AppError } from '../middleware/errorHandler.js';

/**
 * Parses and validates an ISO-compatible date string, returning ISO 8601 output.
 * @param {unknown} value
 * @param {string} fieldName
 */
function parseValidDate(value, fieldName) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(`${fieldName} is required`, 400);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(`${fieldName} must be a valid date and time`, 400);
  }
  return parsed.toISOString();
}

/**
 * Validates non-empty string fields.
 */
function parseRequiredText(value, fieldName) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(`${fieldName} is required`, 400);
  }
  return value.trim();
}

/**
 * Validates ticket price (finite number >= 0).
 */
function parseTicketPrice(value) {
  const num = typeof value === 'number' ? value : Number(value);
  if (value === '' || value === null || value === undefined || !Number.isFinite(num) || num < 0) {
    throw new AppError('ticketPrice must be a non-negative number', 400);
  }
  return Number(num.toFixed(2));
}

/**
 * Validates whole integer seat counts.
 */
function parseSeatCount(value, { min = 0, fieldName = 'seatsAvailable' } = {}) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
    throw new AppError(`${fieldName} must be a whole number of at least ${min}`, 400);
  }
  return value;
}

/**
 * Business logic for event management and search.
 */
export class EventService {
  /**
   * @param {import('../repositories/eventRepository.js').EventRepository} eventRepository
   */
  constructor(eventRepository) {
    this.eventRepository = eventRepository;
  }

  createEvent(payload) {
    const eventCode = parseRequiredText(payload.eventCode, 'eventCode').toUpperCase();
    const name = parseRequiredText(payload.name, 'name');
    const venue = parseRequiredText(payload.venue, 'venue');
    const category = parseRequiredText(payload.category, 'category').toLowerCase();
    const dateTime = parseValidDate(payload.dateTime, 'dateTime');
    const ticketPrice = parseTicketPrice(payload.ticketPrice);
    const seatsAvailable = parseSeatCount(payload.seatsAvailable, {
      min: 0,
      fieldName: 'seatsAvailable',
    });

    const existing = this.eventRepository.findByCode(eventCode);
    if (existing) {
      throw new AppError(`An event with code "${eventCode}" already exists`, 409);
    }

    return this.eventRepository.create({
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
    });
  }

  listEvents({ includePast = false } = {}) {
    return this.eventRepository.findAll({
      nowIso: new Date().toISOString(),
      includePast,
    });
  }

  searchEvents(query) {
    const minPrice =
      query.minPrice !== undefined && query.minPrice !== '' ? Number(query.minPrice) : undefined;
    const maxPrice =
      query.maxPrice !== undefined && query.maxPrice !== '' ? Number(query.maxPrice) : undefined;

    if (minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0)) {
      throw new AppError('minPrice must be a non-negative number', 400);
    }
    if (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0)) {
      throw new AppError('maxPrice must be a non-negative number', 400);
    }

    const startDate =
      query.startDate && String(query.startDate).trim()
        ? parseValidDate(String(query.startDate), 'startDate')
        : undefined;
    const endDate =
      query.endDate && String(query.endDate).trim()
        ? parseValidDate(String(query.endDate), 'endDate')
        : undefined;

    return this.eventRepository.search({
      q: query.q ? String(query.q).trim() : undefined,
      name: query.name ? String(query.name).trim() : undefined,
      venue: query.venue ? String(query.venue).trim() : undefined,
      category: query.category ? String(query.category).trim() : undefined,
      startDate,
      endDate,
      minPrice,
      maxPrice,
      nowIso: new Date().toISOString(),
      includePast: query.includePast === 'true',
    });
  }

  updateEvent(id, payload) {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    const updates = {};

    if (payload.eventCode !== undefined) {
      const normalizedCode = parseRequiredText(payload.eventCode, 'eventCode').toUpperCase();
      const conflict = this.eventRepository.findByCode(normalizedCode);
      if (conflict && conflict.id !== id) {
        throw new AppError(`An event with code "${normalizedCode}" already exists`, 409);
      }
      updates.eventCode = normalizedCode;
    }

    if (payload.name !== undefined) {
      updates.name = parseRequiredText(payload.name, 'name');
    }
    if (payload.venue !== undefined) {
      updates.venue = parseRequiredText(payload.venue, 'venue');
    }
    if (payload.category !== undefined) {
      updates.category = parseRequiredText(payload.category, 'category').toLowerCase();
    }
    if (payload.dateTime !== undefined) {
      updates.dateTime = parseValidDate(payload.dateTime, 'dateTime');
    }
    if (payload.ticketPrice !== undefined) {
      updates.ticketPrice = parseTicketPrice(payload.ticketPrice);
    }
    if (payload.seatsAvailable !== undefined) {
      updates.seatsAvailable = parseSeatCount(payload.seatsAvailable, {
        min: 0,
        fieldName: 'seatsAvailable',
      });
    }

    return this.eventRepository.update(id, updates);
  }

  addSeats(id, seats) {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    const validSeats = parseSeatCount(seats, { min: 1, fieldName: 'seats' });
    return this.eventRepository.addSeats(id, validSeats);
  }

  deleteEvent(id) {
    const deleted = this.eventRepository.deleteById(id);
    if (!deleted) {
      throw new AppError('Event not found', 404);
    }
  }
}
