import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors';

// Express recognises error middleware by its 4 parameters.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message });
  }
  // body-parser tags invalid JSON with this type; it's the client's fault, so 400 not 500.
  if ((err as { type?: string })?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON body' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
}
