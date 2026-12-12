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
    events.create({ title: 'Indie Rock Night', venue: 'City Arena', date: inDays(7), price: 499, capacity: 120 });
    events.create({ title: 'Stand-up Comedy Special', venue: 'Laugh Club', date: inDays(14), price: 299, capacity: 60 });
    events.create({ title: 'Tech Meetup: TDD in Practice', venue: 'Innovation Hub', date: inDays(21), price: 0, capacity: 40 });
  }
  console.log('Seeded. admin@example.com / adminpass123, user@example.com / password123');
}
seed();
