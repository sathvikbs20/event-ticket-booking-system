import { Router } from 'express';
import { requireAdmin } from '../middleware/authMiddleware.js';

/**
 * Mounts /api/events routes.
 * Note: /search is declared before /:id routes to avoid parameter collision.
 */
export function createEventRouter(eventController, authenticate, bookingController) {
  const router = Router();

  router.use(authenticate);

  router.get('/', eventController.list);
  router.get('/search', eventController.search);
  router.post('/', requireAdmin, eventController.create);
  router.put('/:id', requireAdmin, eventController.update);
  router.delete('/:id', requireAdmin, eventController.remove);
  router.post('/:id/add-seats', requireAdmin, eventController.addSeats);

  if (bookingController) {
    router.post('/:id/book', bookingController.book);
  }

  return router;
}
