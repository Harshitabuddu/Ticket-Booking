import Database from 'better-sqlite3';

export type Db = Database.Database;

export function createDb(file: string): Db {
  const db = new Database(file);
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      code            TEXT NOT NULL,
      name            TEXT NOT NULL,
      venue           TEXT NOT NULL,
      category        TEXT NOT NULL,
      date            TEXT NOT NULL,            -- ISO-8601 UTC string
      price           REAL NOT NULL CHECK (price >= 0),
      seats_available INTEGER NOT NULL CHECK (seats_available >= 0)
    );

    -- Safety net: the service checks first for a friendly error, the index guarantees it.
    CREATE UNIQUE INDEX IF NOT EXISTS idx_events_code ON events(code);

    CREATE TABLE IF NOT EXISTS bookings (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id   INTEGER NOT NULL REFERENCES users(id),
      event_id  INTEGER NOT NULL REFERENCES events(id),
      tickets   INTEGER NOT NULL CHECK (tickets >= 1),
      ticket_price REAL NOT NULL,   -- price per ticket AT THE TIME of booking
      total_price  REAL NOT NULL,   -- ticket_price * tickets, stored so later price edits don't change it
      status    TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled')),
      booked_at TEXT NOT NULL
    );
  `);
  return db;
}
