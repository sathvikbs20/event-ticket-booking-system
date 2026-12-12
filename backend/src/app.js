import express from 'express';
import cors from 'cors';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAuthenticate } from './middleware/authMiddleware.js';
import { UserRepository } from './repositories/userRepository.js';
import { AuthService } from './services/authService.js';
import { createAuthController } from './controllers/authController.js';
import { createAuthRouter } from './routes/authRoutes.js';

/**
 * Creates and configures the Express application instance.
 * Accepts dependencies via options for clean testability (Dependency Inversion).
 *
 * @param {{ db: import('node:sqlite').DatabaseSync, jwtSecret?: string, jwtExpiresIn?: string, corsOrigin?: string }} options
 * @returns {import('express').Express}
 */
export function createApp({
  db,
  jwtSecret = 'dev-event-ticket-booking-secret-key',
  jwtExpiresIn = '24h',
  corsOrigin = '*',
}) {
  const app = express();

  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Wire repositories, services, and middleware
  const userRepository = new UserRepository(db);
  const authService = new AuthService({ userRepository, jwtSecret, jwtExpiresIn });
  const authenticate = createAuthenticate(jwtSecret, userRepository);
  const authController = createAuthController(authService);

  app.use('/api/auth', createAuthRouter(authController, authenticate));

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  app.locals.db = db;

  return app;
}
