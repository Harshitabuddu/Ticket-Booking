import { BookingService } from '../../src/services/bookingService';
import { EventService } from '../../src/services/eventService';
import { createTestDb, daysFromNow, makeUser, validEvent } from '../helpers';

describe('BookingService cancel/list and event delete guard', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let events: EventService;
  let bookings: BookingService;
  let userId: number;
  let otherId: number;

  beforeEach(async () => {
    ctx = createTestDb();
    events = new EventService(ctx.db);
    bookings = new BookingService(ctx.db);
    userId = (await makeUser(ctx.db, 'a@example.com')).id;
    otherId = (await makeUser(ctx.db, 'b@example.com')).id;
  });
  afterEach(() => ctx.cleanup());

  it('cancelling marks the booking cancelled and returns the tickets to the seats available', () => {
    const e = events.create(validEvent({ seatsAvailable: 10 }));
    const b = bookings.book(userId, e.id, 4);
    expect(bookings.cancel(userId, b.id)).toMatchObject({ id: b.id, status: 'cancelled' });
    expect(events.get(e.id).seatsAvailable).toBe(10);
  });

  it('returned seats can be booked again', () => {
    const e = events.create(validEvent({ seatsAvailable: 2 }));
    const b = bookings.book(userId, e.id, 2);
    bookings.cancel(userId, b.id);
    expect(() => bookings.book(otherId, e.id, 2)).not.toThrow();
  });

  it("refuses to cancel someone else's booking (403) and leaves it confirmed", () => {
    const e = events.create(validEvent({ seatsAvailable: 10 }));
    const b = bookings.book(userId, e.id, 2);
    expect(() => bookings.cancel(otherId, b.id)).toThrow(expect.objectContaining({ status: 403 }));
    expect(bookings.listForUser(userId)[0].status).toBe('confirmed');
    expect(events.get(e.id).seatsAvailable).toBe(8);
  });

  it('returns 404 for an unknown booking', () => {
    expect(() => bookings.cancel(userId, 999)).toThrow(expect.objectContaining({ status: 404 }));
  });

  it('cannot be cancelled twice (409) and seats are not returned twice', () => {
    const e = events.create(validEvent({ seatsAvailable: 10 }));
    const b = bookings.book(userId, e.id, 2);
    bookings.cancel(userId, b.id);
    expect(() => bookings.cancel(userId, b.id)).toThrow(expect.objectContaining({ status: 409 }));
    expect(events.get(e.id).seatsAvailable).toBe(10);
  });

  it('cannot cancel once the event has started (400)', () => {
    const monthAgo = () => new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const e = new EventService(ctx.db, monthAgo).create(validEvent({ date: daysFromNow(-5) }));
    const b = new BookingService(ctx.db, monthAgo).book(userId, e.id, 1);
    expect(() => bookings.cancel(userId, b.id)).toThrow(expect.objectContaining({ status: 400 }));
  });

  it("lists only the user's own bookings, newest first, with event name and date", () => {
    const e1 = events.create(validEvent({ name: 'First' }));
    const e2 = events.create(validEvent({ name: 'Second' }));
    bookings.book(userId, e1.id, 1);
    bookings.book(userId, e2.id, 2);
    bookings.book(otherId, e1.id, 1);
    const mine = bookings.listForUser(userId);
    expect(mine.map((b) => b.eventName)).toEqual(['Second', 'First']);
    expect(mine.every((b) => b.userId === userId)).toBe(true);
    expect(mine[0]).toMatchObject({ tickets: 2, eventDate: e2.date });
  });

  it('prevents deleting an event that has confirmed bookings (409), but allows it after cancellation', () => {
    const e = events.create(validEvent());
    const b = bookings.book(userId, e.id, 1);
    expect(() => events.delete(e.id)).toThrow(expect.objectContaining({ status: 409 }));
    bookings.cancel(userId, b.id);
    expect(() => events.delete(e.id)).not.toThrow();
  });
});
