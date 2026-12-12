import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../errors';

export type Role = 'user' | 'admin';
export interface AuthUser {
  id: number;
  role: Role;
}
export type AuthedRequest = Request & { user?: AuthUser };

// Reads "Authorization: Bearer <token>", verifies it, and attaches req.user.
export function authenticate(jwtSecret: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return next(new AppError(401, 'Authentication required'));
    try {
      const payload = jwt.verify(token, jwtSecret) as jwt.JwtPayload;
      (req as AuthedRequest).user = { id: Number(payload.sub), role: payload.role as Role };
      next();
    } catch {
      next(new AppError(401, 'Invalid or expired token'));
    }
  };
}

// Must run AFTER authenticate().
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const user = (req as AuthedRequest).user;
    if (!user) return next(new AppError(401, 'Authentication required'));
    if (!roles.includes(user.role)) return next(new AppError(403, 'Forbidden'));
    next();
  };
}
