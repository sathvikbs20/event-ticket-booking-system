import { parsePositiveId } from '../utils/validators.js';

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
