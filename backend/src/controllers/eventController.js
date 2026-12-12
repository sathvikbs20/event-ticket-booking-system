import { parsePositiveId } from '../utils/validators.js';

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
        const id = parsePositiveId(req.params.id, 'event ID');
        const event = eventService.updateEvent(id, req.body || {});
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    },

    addSeats: (req, res, next) => {
      try {
        const id = parsePositiveId(req.params.id, 'event ID');
        const event = eventService.addSeats(id, req.body?.seats);
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    },

    remove: (req, res, next) => {
      try {
        const id = parsePositiveId(req.params.id, 'event ID');
        eventService.deleteEvent(id);
        res.status(200).json({ message: 'Event deleted successfully' });
      } catch (err) {
        next(err);
      }
    },
  };
}
