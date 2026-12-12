import { Db } from '../db';
import { AppError } from '../errors';

export const MAX_TICKETS_PER_BOOKING = 10;

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  quantity: number;
  status: 'confirmed' | 'cancelled';
  totalPrice: number;
}

export interface BookingWithEvent extends Booking {
  eventTitle: string;
  createdAt: string;
}

export class BookingService {
  constructor(private db: Db, private now: () => Date = () => new Date()) {}

  book(userId: number, eventId: number, quantity: number): Booking {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_TICKETS_PER_BOOKING) {
      throw new AppError(400, `Quantity must be a whole number between 1 and ${MAX_TICKETS_PER_BOOKING}`);
    }

    // One transaction: check seats + insert happen atomically, so two requests can't oversell.
    const run = this.db.transaction(() => {
      const event = this.db
        .prepare(
          `SELECT e.price, e.date,
                  e.capacity - COALESCE((SELECT SUM(b.quantity) FROM bookings b
                                          WHERE b.event_id = e.id AND b.status = 'confirmed'), 0) AS available
           FROM events e WHERE e.id = ?`,
        )
        .get(eventId) as { price: number; date: string; available: number } | undefined;

      if (!event) throw new AppError(404, 'Event not found');
      if (new Date(event.date).getTime() <= this.now().getTime()) throw new AppError(400, 'This event has already started');
      if (quantity > event.available) throw new AppError(409, `Only ${event.available} seat(s) left`);

      const result = this.db
        .prepare("INSERT INTO bookings (user_id, event_id, quantity, status) VALUES (?, ?, ?, 'confirmed')")
        .run(userId, eventId, quantity);

      return {
        id: Number(result.lastInsertRowid),
        userId,
        eventId,
        quantity,
        status: 'confirmed' as const,
        totalPrice: event.price * quantity,
      };
    });
    return run();
  }

  cancel(userId: number, bookingId: number): Booking {
    const run = this.db.transaction(() => {
      // Scoping the query by user_id means other people's bookings look like "not found".
      const row = this.db
        .prepare(
          `SELECT b.id, b.user_id AS userId, b.event_id AS eventId, b.quantity, b.status, e.price, e.date
           FROM bookings b JOIN events e ON e.id = b.event_id
           WHERE b.id = ? AND b.user_id = ?`,
        )
        .get(bookingId, userId) as (Booking & { price: number; date: string }) | undefined;

      if (!row) throw new AppError(404, 'Booking not found');
      if (row.status === 'cancelled') throw new AppError(409, 'Booking is already cancelled');
      if (new Date(row.date).getTime() <= this.now().getTime()) throw new AppError(400, 'Cannot cancel after the event has started');

      this.db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
      return {
        id: row.id,
        userId: row.userId,
        eventId: row.eventId,
        quantity: row.quantity,
        status: 'cancelled' as const,
        totalPrice: row.price * row.quantity,
      };
    });
    return run();
  }

  listForUser(userId: number): BookingWithEvent[] {
    return this.db
      .prepare(
        `SELECT b.id, b.user_id AS userId, b.event_id AS eventId, b.quantity, b.status,
                e.price * b.quantity AS totalPrice, e.title AS eventTitle, b.created_at AS createdAt
         FROM bookings b JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.id DESC`,
      )
      .all(userId) as BookingWithEvent[];
  }
}
