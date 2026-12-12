import { env } from './config/env.js';
import { createDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

async function startServer() {
  const db = createDatabase(env.dbPath);
  await seedDatabase(db);

  const app = createApp({
    db,
    jwtSecret: env.jwtSecret,
    jwtExpiresIn: env.jwtExpiresIn,
    corsOrigin: env.corsOrigin,
  });

  app.listen(env.port, () => {
    console.log(`Event Ticket Booking API running on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
