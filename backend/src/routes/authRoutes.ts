import { Router } from 'express';
import { AuthedRequest, authenticate } from '../middleware/auth';
import { AuthService } from '../services/authService';

export function authRoutes(auth: AuthService, jwtSecret: string) {
  const router = Router();

  router.post('/register', async (req, res, next) => {
    try {
      const { name, email, password } = req.body ?? {}; // role is deliberately NOT read
      const user = await auth.register({ name, email, password });
      res.status(201).json(user);
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const { email, password } = req.body ?? {};
      res.status(200).json(await auth.login(email, password));
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', authenticate(jwtSecret), (req, res, next) => {
    try {
      res.json(auth.getUser((req as AuthedRequest).user!.id));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
