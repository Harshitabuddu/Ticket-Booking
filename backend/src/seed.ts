// Demo data for local development / screenshots: npm run seed
import { createDb } from './db';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';

async function seed() {
  const db = createDb(process.env.DB_FILE ?? 'ticket-booking.db');
  const auth = new AuthService(db, process.env.JWT_SECRET ?? 'dev-only-secret-change-me');
  await auth.ensureAdmin({ name: 'Admin', email: 'admin@example.com', password: 'adminpass123' });
  try {
    await auth.register({ name: 'Demo User', email: 'user@example.com', password: 'password123' });
  } catch {
    /* already exists */
  }
  const events = new EventService(db);
  const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString();
  if (events.list().length === 0) {
    events.create({ code: 'ROCK-01', name: 'Indie Rock Night', venue: 'City Arena', category: 'concert', date: inDays(7), price: 499, seatsAvailable: 120 });
    events.create({ code: 'COMEDY-01', name: 'Stand-up Comedy Special', venue: 'Laugh Club', category: 'theatre', date: inDays(14), price: 299, seatsAvailable: 60 });
    events.create({ code: 'TECH-01', name: 'Tech Meetup: TDD in Practice', venue: 'Innovation Hub', category: 'conference', date: inDays(21), price: 0, seatsAvailable: 40 });
    events.create({ code: 'SPORT-01', name: 'City Marathon', venue: 'Riverside Park', category: 'sports', date: inDays(30), price: 150, seatsAvailable: 500 });
  }
  console.log('Seeded. admin@example.com / adminpass123, user@example.com / password123');
}
seed();
