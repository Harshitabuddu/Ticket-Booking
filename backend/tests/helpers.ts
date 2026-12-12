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

export const validEvent = (over: Record<string, unknown> = {}) => ({
  title: 'Rock Night',
  venue: 'City Arena',
  date: daysFromNow(10),
  price: 499,
  capacity: 100,
  ...over,
});
