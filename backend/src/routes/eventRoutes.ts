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

  // Declared BEFORE '/:id', otherwise Express would read "search" as an id.
  router.get('/search', (req, res) => res.json(events.search(req.query)));

  router.get('/:id', (req, res) => {
    res.json(events.get(parseId(req.params.id)));
  });

  router.post('/', adminOnly, (req, res) => {
    res.status(201).json(events.create(req.body ?? {}));
  });

  router.put('/:id', adminOnly, (req, res) => {
    res.json(events.update(parseId(req.params.id), req.body ?? {}));
  });

  router.post('/:id/add-seats', adminOnly, (req, res) => {
    res.json(events.addSeats(parseId(req.params.id), req.body?.seats));
  });

  router.delete('/:id', adminOnly, (req, res) => {
    events.delete(parseId(req.params.id));
    res.status(204).send();
  });

  return router;
}
