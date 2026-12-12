import { BookingService } from '../../src/services/bookingService';
import { EventService } from '../../src/services/eventService';
import { createTestDb, makeUser, validEvent } from '../helpers';

describe('Booking price is fixed at booking time', () => {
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

  it('stores the ticket price and total at the time of booking', () => {
    const e = events.create(validEvent({ price: 200, seatsAvailable: 10 }));
    expect(bookings.book(userId, e.id, 3)).toMatchObject({ ticketPrice: 200, totalPrice: 600 });
  });

  it('keeps the booked price when the event price changes later', () => {
    const e = events.create(validEvent({ price: 200, seatsAvailable: 10 }));
    const b = bookings.book(userId, e.id, 3);
    events.update(e.id, { price: 500 });

    expect(bookings.listForUser(userId)[0]).toMatchObject({ ticketPrice: 200, totalPrice: 600 });
    expect(bookings.cancel(userId, b.id).totalPrice).toBe(600);
    expect(bookings.book(userId, e.id, 1).totalPrice).toBe(500); // new bookings use the new price
  });
});
