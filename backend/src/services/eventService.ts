import { Db } from '../db';
import { AppError } from '../errors';

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: string;
  date: string;
  price: number;
  seatsAvailable: number;
}

export interface EventRecord extends EventInput {
  id: number;
}

const SELECT_EVENT = `
  SELECT id, code, name, venue, category, date, price, seats_available AS seatsAvailable
  FROM events`;

export class EventService {
  // `now` is injectable so tests can control "the current time".
  constructor(private db: Db, private now: () => Date = () => new Date()) {}

  create(input: EventInput): EventRecord {
    const clean = this.validate(input);
    this.assertCodeAvailable(clean.code);
    const result = this.db
      .prepare('INSERT INTO events (code, name, venue, category, date, price, seats_available) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(clean.code, clean.name, clean.venue, clean.category, clean.date, clean.price, clean.seatsAvailable);
    return this.get(Number(result.lastInsertRowid));
  }

  list(): EventRecord[] {
    return this.db.prepare(`${SELECT_EVENT} ORDER BY date ASC`).all() as EventRecord[];
  }

  get(id: number): EventRecord {
    const event = this.db.prepare(`${SELECT_EVENT} WHERE id = ?`).get(id) as EventRecord | undefined;
    if (!event) throw new AppError(404, 'Event not found');
    return event;
  }

  update(id: number, patch: Partial<EventInput>): EventRecord {
    const existing = this.get(id);
    // Seats are changed only through add-seats / bookings, never by editing details.
    const { code, name, venue, category, date, price } = { ...existing, ...patch };
    const clean = this.validate({ code, name, venue, category, date, price, seatsAvailable: existing.seatsAvailable }, patch.date !== undefined);
    this.assertCodeAvailable(clean.code, id);
    this.db
      .prepare('UPDATE events SET code = ?, name = ?, venue = ?, category = ?, date = ?, price = ? WHERE id = ?')
      .run(clean.code, clean.name, clean.venue, clean.category, clean.date, clean.price, id);
    return this.get(id);
  }

  delete(id: number): void {
    this.get(id); // throws 404 if missing
    const confirmed = this.db
      .prepare("SELECT COUNT(*) AS c FROM bookings WHERE event_id = ? AND status = 'confirmed'")
      .get(id) as { c: number };
    if (confirmed.c > 0) throw new AppError(409, 'Cannot delete an event that has confirmed bookings');
    // Only cancelled bookings can remain; remove them first because of the foreign key.
    this.db.transaction(() => {
      this.db.prepare('DELETE FROM bookings WHERE event_id = ?').run(id);
      this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    })();
  }

  // Codes are stored normalised (trimmed, upper-case), so a plain equality check is case-insensitive.
  private assertCodeAvailable(code: string, exceptId?: number): void {
    const clash = this.db.prepare('SELECT id FROM events WHERE code = ? AND id IS NOT ?').get(code, exceptId ?? null);
    if (clash) throw new AppError(409, `Event code "${code}" is already in use`);
  }

  private validate(input: EventInput, checkFuture = true): EventInput {
    const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
    const code = text(input.code).toUpperCase();
    const name = text(input.name);
    const venue = text(input.venue);
    const category = text(input.category).toLowerCase();
    if (!code) throw new AppError(400, 'Event code is required');
    if (!name) throw new AppError(400, 'Name is required');
    if (!venue) throw new AppError(400, 'Venue is required');
    if (!category) throw new AppError(400, 'Category is required');

    const when = new Date(input.date);
    if (typeof input.date !== 'string' || Number.isNaN(when.getTime())) throw new AppError(400, 'A valid date is required');
    if (checkFuture && when.getTime() <= this.now().getTime()) throw new AppError(400, 'Event date must be in the future');

    if (typeof input.price !== 'number' || !Number.isFinite(input.price) || input.price < 0) {
      throw new AppError(400, 'Price must be a number of 0 or more');
    }
    if (!Number.isInteger(input.seatsAvailable) || input.seatsAvailable < 0) {
      throw new AppError(400, 'Seats available must be a whole number of 0 or more');
    }
    return { code, name, venue, category, date: when.toISOString(), price: input.price, seatsAvailable: input.seatsAvailable };
  }
}
