import express from 'express';
import { Db } from './db';
import { errorHandler } from './middleware/errorHandler';
import { authRoutes } from './routes/authRoutes';
import { bookingRoutes } from './routes/bookingRoutes';
import { eventRoutes } from './routes/eventRoutes';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';
import { AuthService } from './services/authService';

export interface AppDeps {
  db: Db;
  jwtSecret: string;
}

export function createApp({ db, jwtSecret }: AppDeps) {
  const app = express();
  app.use(express.json());

  const authService = new AuthService(db, jwtSecret);
  const eventService = new EventService(db);
  const bookingService = new BookingService(db);

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(authService, jwtSecret));

  app.use('/api/events', eventRoutes(eventService, jwtSecret));

  app.use('/api', bookingRoutes(bookingService, jwtSecret));

  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);
  return app;
}
