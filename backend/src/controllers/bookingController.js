import { AppError } from '../middleware/errorHandler.js';

function parsePositiveId(rawId, label = 'ID') {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return id;
}

/**
 * HTTP request handlers for booking endpoints.
 */
export function createBookingController(bookingService) {
  return {
    book: (req, res, next) => {
      try {
        const eventId = parsePositiveId(req.params.id, 'event ID');
        const booking = bookingService.bookTickets({
          userId: req.user.id,
          eventId,
          tickets: req.body?.tickets,
        });
        res.status(201).json({ booking });
      } catch (err) {
        next(err);
      }
    },

    myBookings: (req, res, next) => {
      try {
        const bookings = bookingService.getMyBookings(req.user.id);
        res.status(200).json({ bookings });
      } catch (err) {
        next(err);
      }
    },

    cancel: (req, res, next) => {
      try {
        const bookingId = parsePositiveId(req.params.id, 'booking ID');
        const booking = bookingService.cancelBooking({
          bookingId,
          userId: req.user.id,
        });
        res.status(200).json({ booking });
      } catch (err) {
        next(err);
      }
    },
  };
}
