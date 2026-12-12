import { BookingService } from '../../src/services/bookingService';
import { EventService } from '../../src/services/eventService';
import { createTestDb, daysFromNow, makeUser, validEvent } from '../helpers';

describe('BookingService.book', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let events: EventService;
  let bookings: BookingService;
  let userId: number;

  beforeEach(async () => {
    ctx = createTestDb();
    events = new EventService(ctx.db);
    bookings = new BookingService(ctx.db);
    userId = (await makeUser(ctx.db)).id;
  });
  afterEach(() => ctx.cleanup());

  it('creates a confirmed booking with the total price and booking time', () => {
    const e = events.create(validEvent({ price: 200, seatsAvailable: 10 }));
    const b = bookings.book(userId, e.id, 3);
    expect(b).toMatchObject({ id: expect.any(Number), userId, eventId: e.id, tickets: 3, status: 'confirmed', totalPrice: 600 });
    expect(Number.isNaN(new Date(b.bookedAt).getTime())).toBe(false);
  });

  it('decreases seatsAvailable by the number of tickets', () => {
    const e = events.create(validEvent({ seatsAvailable: 10 }));
    bookings.book(userId, e.id, 4);
    expect(events.get(e.id).seatsAvailable).toBe(6);
    expect(events.list()[0].seatsAvailable).toBe(6);
  });

  it('allows booking exactly the remaining seats, then rejects further bookings (409)', () => {
    const e = events.create(validEvent({ seatsAvailable: 5 }));
    bookings.book(userId, e.id, 3);
    bookings.book(userId, e.id, 2);
    expect(() => bookings.book(userId, e.id, 1)).toThrow(expect.objectContaining({ status: 409 }));
  });

  it('rejects more tickets than seats available (409) and leaves seats unchanged', () => {
    const e = events.create(validEvent({ seatsAvailable: 5 }));
    expect(() => bookings.book(userId, e.id, 6)).toThrow(expect.objectContaining({ status: 409 }));
    expect(events.get(e.id).seatsAvailable).toBe(5);
  });

  it.each([[0], [-1], [1.5], ['2' as any], [null as any]])('rejects tickets=%p with 400', (t) => {
    const e = events.create(validEvent({ seatsAvailable: 50 }));
    expect(() => bookings.book(userId, e.id, t)).toThrow(expect.objectContaining({ status: 400 }));
    expect(events.get(e.id).seatsAvailable).toBe(50);
  });

  it('has no upper limit per booking other than the seats available', () => {
    const e = events.create(validEvent({ seatsAvailable: 50 }));
    expect(bookings.book(userId, e.id, 25).tickets).toBe(25);
    expect(events.get(e.id).seatsAvailable).toBe(25);
  });

  it('returns 404 for an unknown event', () => {
    expect(() => bookings.book(userId, 999, 1)).toThrow(expect.objectContaining({ status: 404 }));
  });

  it('rejects booking an event that has already started (400)', () => {
    const past = new EventService(ctx.db, () => new Date(Date.now() - 30 * 24 * 3600 * 1000));
    const e = past.create(validEvent({ date: daysFromNow(-5) }));
    expect(() => bookings.book(userId, e.id, 1)).toThrow(expect.objectContaining({ status: 400 }));
  });
});
