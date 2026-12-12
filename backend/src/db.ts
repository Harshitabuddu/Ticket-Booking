/* eslint-disable @typescript-eslint/no-require-imports */

export interface RunResult {
  changes: number | bigint;
  lastInsertRowid: number | bigint;
}

export interface Statement {
  run(...params: unknown[]): RunResult;
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
}

/** The small slice of a SQLite API that the services use. Both drivers below implement it. */
export interface Db {
  readonly driver: 'better-sqlite3' | 'node:sqlite';
  prepare(sql: string): Statement;
  exec(sql: string): void;
  transaction<T>(fn: () => T): () => T;
  close(): void;
}

// node:sqlite (built into Node 22.5+) returns null-prototype rows; copy them into plain objects.
const plain = <T>(row: T): T => (row ? { ...row } : row);

class NodeSqliteDb implements Db {
  readonly driver = 'node:sqlite' as const;
  private raw: any;
  constructor(raw: any) {
    this.raw = raw;
  }
  prepare(sql: string): Statement {
    const st = this.raw.prepare(sql);
    return {
      run: (...p) => st.run(...p),
      get: (...p) => plain(st.get(...p)),
      all: (...p) => st.all(...p).map(plain),
    };
  }
  exec(sql: string) {
    this.raw.exec(sql);
  }
  transaction<T>(fn: () => T): () => T {
    return () => {
      this.raw.exec('BEGIN');
      try {
        const result = fn();
        this.raw.exec('COMMIT');
        return result;
      } catch (err) {
        this.raw.exec('ROLLBACK');
        throw err;
      }
    };
  }
  close() {
    this.raw.close();
  }
}

/**
 * Prefers better-sqlite3 (fast, native). It is an *optional* dependency: on machines where it
 * cannot be installed (e.g. Windows with a very new Node and no C++ build tools) we fall back to
 * Node's built-in node:sqlite. Set DB_DRIVER=node-sqlite to force the built-in driver.
 */
function open(file: string): Db {
  if (process.env.DB_DRIVER !== 'node-sqlite') {
    try {
      const Better = require('better-sqlite3');
      const db = new Better(file);
      db.driver = 'better-sqlite3';
      return db as Db;
    } catch {
      /* not installed or failed to load: fall through to node:sqlite */
    }
  }
  try {
    const { DatabaseSync } = require('node:sqlite');
    return new NodeSqliteDb(new DatabaseSync(file));
  } catch {
    throw new Error('No SQLite driver available. Install better-sqlite3 or use Node 22.5+ (built-in node:sqlite).');
  }
}

export function createDb(file: string): Db {
  const db = open(file);
  db.exec('PRAGMA foreign_keys = ON');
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
