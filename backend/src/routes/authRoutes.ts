import { Router } from 'express';
import { AuthService } from '../services/authService';

export function authRoutes(auth: AuthService) {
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

  return router;
}
