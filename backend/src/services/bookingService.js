import { AppError } from '../middleware/errorHandler.js';

/**
 * Business logic enforcing ticket booking and cancellation rules.
 */
export class BookingService {
  /**
   * @param {{ bookingRepository: import('../repositories/bookingRepository.js').BookingRepository, eventRepository: import('../repositories/eventRepository.js').EventRepository }} deps
   */
  constructor({ bookingRepository, eventRepository }) {
    this.bookingRepository = bookingRepository;
    this.eventRepository = eventRepository;
  }

  /**
   * Books one or more tickets for an upcoming event.
   */
  bookTickets({ userId, eventId, tickets }) {
    if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
      throw new AppError('Number of tickets must be a whole number of at least 1', 400);
    }

    const event = this.eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    const now = new Date();
    if (new Date(event.dateTime) <= now) {
      throw new AppError('Cannot book tickets for a past event', 400);
    }

    if (tickets > event.seatsAvailable) {
      throw new AppError(
        `Requested ${tickets} ticket(s), but only ${event.seatsAvailable} seat(s) available`,
        400
      );
    }

    const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
    return this.bookingRepository.createBooking({
      userId,
      eventId,
      tickets,
      totalPrice,
      nowIso: now.toISOString(),
    });
  }

  /**
   * Lists all bookings made by the specified user.
   */
  getMyBookings(userId) {
    return this.bookingRepository.findByUserId(userId);
  }

  /**
   * Cancels a confirmed booking owned by the requesting user before the event starts.
   */
  cancelBooking({ bookingId, userId }) {
    const booking = this.bookingRepository.findById(bookingId);
    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.userId !== userId) {
      throw new AppError('You can only cancel your own bookings', 403);
    }

    if (booking.status === 'cancelled') {
      throw new AppError('Booking is already cancelled', 400);
    }

    const now = new Date();
    if (new Date(booking.event.dateTime) <= now) {
      throw new AppError('Cannot cancel a booking after the event has started', 400);
    }

    return this.bookingRepository.cancelBooking({
      bookingId,
      eventId: booking.eventId,
      tickets: booking.tickets,
      nowIso: now.toISOString(),
    });
  }
}
