import { Db } from '../db';
import { AppError } from '../errors';

export const MAX_TICKETS_PER_BOOKING = 10;

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  status: 'confirmed' | 'cancelled';
  ticketPrice: number;
  totalPrice: number;
  bookedAt: string;
}

export interface BookingWithEvent extends Booking {
  eventName: string;
  eventDate: string;
}

export class BookingService {
  constructor(private db: Db, private now: () => Date = () => new Date()) {}

  book(userId: number, eventId: number, tickets: number): Booking {
    if (!Number.isInteger(tickets) || tickets < 1 || tickets > MAX_TICKETS_PER_BOOKING) {
      throw new AppError(400, `Tickets must be a whole number between 1 and ${MAX_TICKETS_PER_BOOKING}`);
    }

    // One transaction: check seats, take them and insert the booking atomically, so two requests can't oversell.
    return this.db.transaction(() => {
      const event = this.db
        .prepare('SELECT price, date, seats_available AS seats FROM events WHERE id = ?')
        .get(eventId) as { price: number; date: string; seats: number } | undefined;

      if (!event) throw new AppError(404, 'Event not found');
      if (new Date(event.date).getTime() <= this.now().getTime()) throw new AppError(400, 'This event has already started');
      if (tickets > event.seats) throw new AppError(409, `Only ${event.seats} seat(s) left`);

      this.db.prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ?').run(tickets, eventId);
      const bookedAt = this.now().toISOString();
      const result = this.db
        .prepare(
          `INSERT INTO bookings (user_id, event_id, tickets, ticket_price, total_price, status, booked_at)
           VALUES (?, ?, ?, ?, ?, 'confirmed', ?)`,
        )
        .run(userId, eventId, tickets, event.price, event.price * tickets, bookedAt);

      return {
        id: Number(result.lastInsertRowid),
        userId,
        eventId,
        tickets,
        status: 'confirmed' as const,
        ticketPrice: event.price,
        totalPrice: event.price * tickets,
        bookedAt,
      };
    })();
  }

  cancel(userId: number, bookingId: number): Booking {
    return this.db.transaction(() => {
      const row = this.db
        .prepare(
          `SELECT b.id, b.user_id AS userId, b.event_id AS eventId, b.tickets, b.status, b.booked_at AS bookedAt,
                  b.ticket_price AS ticketPrice, b.total_price AS totalPrice, e.date
           FROM bookings b JOIN events e ON e.id = b.event_id
           WHERE b.id = ?`,
        )
        .get(bookingId) as (Booking & { date: string }) | undefined;

      if (!row) throw new AppError(404, 'Booking not found');
      if (row.userId !== userId) throw new AppError(403, 'You can only cancel your own bookings');
      if (row.status === 'cancelled') throw new AppError(409, 'Booking is already cancelled');
      if (new Date(row.date).getTime() <= this.now().getTime()) throw new AppError(400, 'Cannot cancel after the event has started');

      this.db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
      this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(row.tickets, row.eventId);
      const { date: _date, ...booking } = row;
      return { ...booking, status: 'cancelled' as const };
    })();
  }

  listForUser(userId: number): BookingWithEvent[] {
    return this.db
      .prepare(
        `SELECT b.id, b.user_id AS userId, b.event_id AS eventId, b.tickets, b.status, b.booked_at AS bookedAt,
                b.ticket_price AS ticketPrice, b.total_price AS totalPrice, e.name AS eventName, e.date AS eventDate
         FROM bookings b JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.id DESC`,
      )
      .all(userId) as BookingWithEvent[];
  }
}
