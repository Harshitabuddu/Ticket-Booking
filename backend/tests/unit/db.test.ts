import { createTestDb } from '../helpers';

describe('createDb (SQLite driver abstraction)', () => {
  let ctx: ReturnType<typeof createTestDb>;
  beforeEach(() => {
    ctx = createTestDb();
  });
  afterEach(() => ctx.cleanup());

  it('reports which SQLite driver is in use', () => {
    expect(['better-sqlite3', 'node:sqlite']).toContain(ctx.db.driver);
  });

  it('enforces foreign keys', () => {
    expect(() =>
      ctx.db.prepare("INSERT INTO bookings (user_id, event_id, tickets, ticket_price, total_price, status, booked_at) VALUES (999, 999, 1, 1, 1, 'confirmed', 'x')").run(),
    ).toThrow();
  });

  it('rolls a transaction back when the callback throws, and commits when it does not', () => {
    const insert = (name: string) =>
      ctx.db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, 'h', 'user')").run(name, `${name}@x.com`);
    const count = () => (ctx.db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number }).c;

    expect(() =>
      ctx.db.transaction(() => {
        insert('a');
        throw new Error('boom');
      })(),
    ).toThrow('boom');
    expect(count()).toBe(0);

    expect(ctx.db.transaction(() => (insert('b'), 'done'))()).toBe('done');
    expect(count()).toBe(1);
  });

  it('returns plain objects, undefined for a missing row, and numeric insert ids', () => {
    expect(ctx.db.prepare('SELECT * FROM users WHERE id = ?').get(1)).toBeUndefined();
    const r = ctx.db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES ('n', 'n@x.com', 'h', 'user')").run();
    expect(Number(r.lastInsertRowid)).toBe(1);
    expect(ctx.db.prepare('SELECT name FROM users').all()).toEqual([{ name: 'n' }]);
  });
});
