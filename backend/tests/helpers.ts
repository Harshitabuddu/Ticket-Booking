import fs from 'fs';
import os from 'os';
import path from 'path';
import { createDb } from '../src/db';

// Real SQLite file in a temp folder, so tests hit an actual database (not :memory:).
export function createTestDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ticket-booking-'));
  const db = createDb(path.join(dir, 'test.db'));
  return {
    db,
    cleanup: () => {
      db.close();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

export const daysFromNow = (n: number) => new Date(Date.now() + n * 24 * 3600 * 1000).toISOString();

let codeCounter = 0;
// Each call gets a fresh unique code, because event codes must be unique.
export const validEvent = (over: Record<string, unknown> = {}) => ({
  code: `EVT-${++codeCounter}`,
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  date: daysFromNow(10),
  price: 499,
  seatsAvailable: 100,
  ...over,
});

import request from 'supertest';
import { AuthService } from '../src/services/authService';

export async function adminToken(app: any, db: any, secret = 'test-secret') {
  await new AuthService(db, secret).ensureAdmin({ name: 'Admin', email: 'admin@example.com', password: 'adminpass123' });
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'adminpass123' });
  return res.body.token as string;
}

export async function userToken(app: any, email = 'user@example.com') {
  await request(app).post('/api/auth/register').send({ name: 'User', email, password: 'password123' });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
  return res.body.token as string;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export async function makeUser(db: any, email = 'user@example.com') {
  return new AuthService(db, 'test-secret').register({ name: 'User', email, password: 'password123' });
}
