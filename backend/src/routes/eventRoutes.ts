import { Router } from 'express';
import { AppError } from '../errors';
import { authenticate, requireRole } from '../middleware/auth';
import { EventService } from '../services/eventService';

export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'Invalid id');
  return id;
}

export function eventRoutes(events: EventService, jwtSecret: string) {
  const router = Router();
  router.use(authenticate(jwtSecret)); // every event route needs a logged-in user
  const adminOnly = requireRole('admin');

  router.get('/', (_req, res) => res.json(events.list()));

  router.get('/:id', (req, res, next) => {
    try {
      res.json(events.get(parseId(req.params.id)));
    } catch (err) {
      next(err);
    }
  });

  router.post('/', adminOnly, (req, res, next) => {
    try {
      res.status(201).json(events.create(req.body ?? {}));
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', adminOnly, (req, res, next) => {
    try {
      res.json(events.update(parseId(req.params.id), req.body ?? {}));
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', adminOnly, (req, res, next) => {
    try {
      events.delete(parseId(req.params.id));
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
