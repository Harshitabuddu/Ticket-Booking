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
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      title    TEXT NOT NULL,
      venue    TEXT NOT NULL,
      date     TEXT NOT NULL,            -- ISO-8601 UTC string
      price    REAL NOT NULL CHECK (price >= 0),
      capacity INTEGER NOT NULL CHECK (capacity >= 1)
    );
  `);
  return db;
}
