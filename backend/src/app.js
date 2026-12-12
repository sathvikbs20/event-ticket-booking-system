import express from 'express';
import cors from 'cors';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

/**
 * Creates and configures the Express application instance.
 * Accepts dependencies via options for clean testability (Dependency Inversion).
 *
 * @param {{ db: import('node:sqlite').DatabaseSync, jwtSecret?: string, jwtExpiresIn?: string, corsOrigin?: string }} options
 * @returns {import('express').Express}
 */
export function createApp({ db, jwtSecret, jwtExpiresIn, corsOrigin = '*' }) {
  const app = express();

  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Feature routes will be mounted here as each TDD slice is implemented.

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  // Keep references accessible to route wiring helpers if needed
  app.locals.db = db;
  app.locals.jwtSecret = jwtSecret;
  app.locals.jwtExpiresIn = jwtExpiresIn;

  return app;
}
