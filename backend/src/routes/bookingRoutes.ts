import { Router } from 'express';
import { AuthedRequest, authenticate } from '../middleware/auth';
import { BookingService } from '../services/bookingService';
import { parseId } from './eventRoutes';

export function bookingRoutes(bookings: BookingService, jwtSecret: string) {
  const router = Router();
  router.use(authenticate(jwtSecret));
  const userId = (req: unknown) => (req as AuthedRequest).user!.id;

  router.post('/events/:id/bookings', (req, res, next) => {
    try {
      res.status(201).json(bookings.book(userId(req), parseId(req.params.id), req.body?.quantity));
    } catch (err) {
      next(err);
    }
  });

  router.get('/bookings', (req, res, next) => {
    try {
      res.json(bookings.listForUser(userId(req)));
    } catch (err) {
      next(err);
    }
  });

  router.delete('/bookings/:id', (req, res, next) => {
    try {
      res.json(bookings.cancel(userId(req), parseId(req.params.id)));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
