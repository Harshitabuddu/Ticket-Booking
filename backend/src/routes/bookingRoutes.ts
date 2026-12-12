import { Router } from 'express';
import { AuthedRequest, authenticate } from '../middleware/auth';
import { BookingService } from '../services/bookingService';
import { parseId } from './eventRoutes';

export function bookingRoutes(bookings: BookingService, jwtSecret: string) {
  const router = Router();
  router.use(authenticate(jwtSecret));
  const userId = (req: unknown) => (req as AuthedRequest).user!.id;

  router.post('/events/:id/book', (req, res) => {
    res.status(201).json(bookings.book(userId(req), parseId(req.params.id), req.body?.tickets));
  });

  router.get('/bookings/me', (req, res) => {
    res.json(bookings.listForUser(userId(req)));
  });

  router.post('/bookings/:id/cancel', (req, res) => {
    res.json(bookings.cancel(userId(req), parseId(req.params.id)));
  });

  return router;
}
