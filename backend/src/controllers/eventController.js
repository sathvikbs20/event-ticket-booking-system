import { AppError } from '../middleware/errorHandler.js';

function parsePositiveId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid event ID', 400);
  }
  return id;
}

/**
 * HTTP request handlers for event endpoints.
 */
export function createEventController(eventService) {
  return {
    create: (req, res, next) => {
      try {
        const event = eventService.createEvent(req.body || {});
        res.status(201).json({ event });
      } catch (err) {
        next(err);
      }
    },

    list: (req, res, next) => {
      try {
        const includePast = req.query.includePast === 'true';
        const events = eventService.listEvents({ includePast });
        res.status(200).json({ events });
      } catch (err) {
        next(err);
      }
    },

    search: (req, res, next) => {
      try {
        const events = eventService.searchEvents(req.query || {});
        res.status(200).json({ events });
      } catch (err) {
        next(err);
      }
    },

    update: (req, res, next) => {
      try {
        const id = parsePositiveId(req.params.id);
        const event = eventService.updateEvent(id, req.body || {});
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    },

    addSeats: (req, res, next) => {
      try {
        const id = parsePositiveId(req.params.id);
        const event = eventService.addSeats(id, req.body?.seats);
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    },

    remove: (req, res, next) => {
      try {
        const id = parsePositiveId(req.params.id);
        eventService.deleteEvent(id);
        res.status(200).json({ message: 'Event deleted successfully' });
      } catch (err) {
        next(err);
      }
    },
  };
}
