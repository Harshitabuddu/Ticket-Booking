import { BookingService } from '../../src/services/bookingService';
import { EventService } from '../../src/services/eventService';
import { createTestDb, makeUser, validEvent } from '../helpers';

describe('EventService.addSeats', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let service: EventService;

  beforeEach(() => {
    ctx = createTestDb();
    service = new EventService(ctx.db);
  });
  afterEach(() => ctx.cleanup());

  it('increases seatsAvailable by the given amount', () => {
    const e = service.create(validEvent({ seatsAvailable: 10 }));
    expect(service.addSeats(e.id, 50).seatsAvailable).toBe(60);
    expect(service.get(e.id).seatsAvailable).toBe(60);
  });

  it('lets a sold-out event be booked again', async () => {
    const user = await makeUser(ctx.db);
    const bookings = new BookingService(ctx.db);
    const e = service.create(validEvent({ seatsAvailable: 1 }));
    bookings.book(user.id, e.id, 1);
    expect(() => bookings.book(user.id, e.id, 1)).toThrow(expect.objectContaining({ status: 409 }));
    service.addSeats(e.id, 2);
    expect(() => bookings.book(user.id, e.id, 2)).not.toThrow();
  });

  it.each([[0], [-5], [1.5], ['10' as any], [undefined as any]])('rejects seats=%p with 400', (seats) => {
    const e = service.create(validEvent({ seatsAvailable: 10 }));
    expect(() => service.addSeats(e.id, seats)).toThrow(expect.objectContaining({ status: 400 }));
    expect(service.get(e.id).seatsAvailable).toBe(10);
  });

  it('returns 404 for an unknown event', () => {
    expect(() => service.addSeats(999, 5)).toThrow(expect.objectContaining({ status: 404 }));
  });
});
