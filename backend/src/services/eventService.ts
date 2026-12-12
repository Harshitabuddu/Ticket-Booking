import { Db } from '../db';
import { AppError } from '../errors';

export interface EventInput {
  title: string;
  venue: string;
  date: string;
  price: number;
  capacity: number;
}

export interface EventRecord extends EventInput {
  id: number;
  availableSeats: number;
}

// capacity minus seats held by *confirmed* bookings (cancelled ones free their seats).
const SELECT_EVENT = `
  SELECT e.*,
         e.capacity - COALESCE(
           (SELECT SUM(b.quantity) FROM bookings b WHERE b.event_id = e.id AND b.status = 'confirmed'), 0
         ) AS availableSeats
  FROM events e`;

export class EventService {
  // `now` is injectable so tests can control "the current time".
  constructor(private db: Db, private now: () => Date = () => new Date()) {}

  create(input: EventInput): EventRecord {
    const clean = this.validate(input);
    const result = this.db
      .prepare('INSERT INTO events (title, venue, date, price, capacity) VALUES (?, ?, ?, ?, ?)')
      .run(clean.title, clean.venue, clean.date, clean.price, clean.capacity);
    return this.get(Number(result.lastInsertRowid));
  }

  list(): EventRecord[] {
    return this.db.prepare(`${SELECT_EVENT} ORDER BY e.date ASC`).all() as EventRecord[];
  }

  get(id: number): EventRecord {
    const event = this.db.prepare(`${SELECT_EVENT} WHERE e.id = ?`).get(id) as EventRecord | undefined;
    if (!event) throw new AppError(404, 'Event not found');
    return event;
  }

  update(id: number, patch: Partial<EventInput>): EventRecord {
    const existing = this.get(id);
    const merged = { ...existing, ...patch } as EventInput;
    // Only enforce "must be in the future" when the date is actually being changed.
    const clean = this.validate(merged, patch.date !== undefined);
    const booked = existing.capacity - existing.availableSeats;
    if (clean.capacity < booked) {
      throw new AppError(409, `Cannot reduce capacity below the ${booked} seat(s) already booked`);
    }
    this.db
      .prepare('UPDATE events SET title = ?, venue = ?, date = ?, price = ?, capacity = ? WHERE id = ?')
      .run(clean.title, clean.venue, clean.date, clean.price, clean.capacity, id);
    return this.get(id);
  }

  delete(id: number): void {
    const event = this.get(id); // throws 404 if missing
    if (event.availableSeats < event.capacity) {
      throw new AppError(409, 'Cannot delete an event that has confirmed bookings');
    }
    // Only cancelled bookings can remain; remove them first because of the foreign key.
    this.db.transaction(() => {
      this.db.prepare('DELETE FROM bookings WHERE event_id = ?').run(id);
      this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    })();
  }

  private validate(input: EventInput, checkFuture = true): EventInput {
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    const venue = typeof input.venue === 'string' ? input.venue.trim() : '';
    if (!title) throw new AppError(400, 'Title is required');
    if (!venue) throw new AppError(400, 'Venue is required');

    const when = new Date(input.date);
    if (typeof input.date !== 'string' || Number.isNaN(when.getTime())) throw new AppError(400, 'A valid date is required');
    if (checkFuture && when.getTime() <= this.now().getTime()) throw new AppError(400, 'Event date must be in the future');

    if (typeof input.price !== 'number' || !Number.isFinite(input.price) || input.price < 0) {
      throw new AppError(400, 'Price must be a number of 0 or more');
    }
    if (!Number.isInteger(input.capacity) || input.capacity < 1) {
      throw new AppError(400, 'Capacity must be a whole number of at least 1');
    }
    return { title, venue, date: when.toISOString(), price: input.price, capacity: input.capacity };
  }
}
