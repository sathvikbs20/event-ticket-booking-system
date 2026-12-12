import bcrypt from 'bcryptjs';
import { UserRepository } from '../repositories/userRepository.js';
import { EventRepository } from '../repositories/eventRepository.js';

function daysFromNowIso(days, hour = 19) {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
}

/**
 * Seeds default demo accounts (admin + regular user) and initial upcoming events
 * only when the database tables are empty.
 *
 * @param {import('node:sqlite').DatabaseSync} db
 */
export async function seedDatabase(db) {
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);

  const adminEmail = 'admin@eventbook.com';
  if (!userRepo.findByEmail(adminEmail)) {
    const adminHash = await bcrypt.hash('Admin@123', 10);
    userRepo.create({
      name: 'Event Admin',
      email: adminEmail,
      passwordHash: adminHash,
      role: 'admin',
    });
  }

  const demoUserEmail = 'user@eventbook.com';
  if (!userRepo.findByEmail(demoUserEmail)) {
    const userHash = await bcrypt.hash('User@123', 10);
    userRepo.create({
      name: 'Alex Morgan',
      email: demoUserEmail,
      passwordHash: userHash,
      role: 'user',
    });
  }

  const existingEvents = db.prepare('SELECT COUNT(*) AS count FROM events').get();
  if (existingEvents.count === 0) {
    const sampleEvents = [
      {
        eventCode: 'CON-2026-01',
        name: 'Midnight Electric Symphony',
        venue: 'Grand Civic Arena',
        category: 'concert',
        dateTime: daysFromNowIso(7, 20),
        ticketPrice: 75,
        seatsAvailable: 120,
      },
      {
        eventCode: 'CNF-2026-02',
        name: 'Cloud & AI Builders Summit',
        venue: 'Metro Convention Hall',
        category: 'conference',
        dateTime: daysFromNowIso(14, 9),
        ticketPrice: 149,
        seatsAvailable: 200,
      },
      {
        eventCode: 'SPR-2026-03',
        name: 'Premier League Derby Night',
        venue: 'National Stadium',
        category: 'sports',
        dateTime: daysFromNowIso(21, 18),
        ticketPrice: 95,
        seatsAvailable: 350,
      },
      {
        eventCode: 'THT-2026-04',
        name: 'The Glass Orchestra',
        venue: 'Royal Lyric Theatre',
        category: 'theatre',
        dateTime: daysFromNowIso(28, 19),
        ticketPrice: 60,
        seatsAvailable: 45,
      },
      {
        eventCode: 'CON-2026-05',
        name: 'Indie Horizon Acoustic Live',
        venue: 'Harbor Pavilion',
        category: 'concert',
        dateTime: daysFromNowIso(35, 20),
        ticketPrice: 40,
        seatsAvailable: 8,
      },
      {
        eventCode: 'CNF-2026-06',
        name: 'Modern Web Architecture Day',
        venue: 'Tech Hub Auditorium',
        category: 'conference',
        dateTime: daysFromNowIso(42, 10),
        ticketPrice: 0,
        seatsAvailable: 0,
      },
    ];

    for (const ev of sampleEvents) {
      eventRepo.create(ev);
    }
  }
}
