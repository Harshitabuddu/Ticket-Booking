import { EventService } from '../../src/services/eventService';
import { createTestDb, validEvent, daysFromNow } from '../helpers';

describe('EventService create/list/get', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let service: EventService;

  beforeEach(() => {
    ctx = createTestDb();
    service = new EventService(ctx.db);
  });
  afterEach(() => ctx.cleanup());

  it('creates an event with every required field', () => {
    const e = service.create(validEvent({ code: 'ROCK-01' }));
    expect(e).toMatchObject({
      id: expect.any(Number),
      code: 'ROCK-01',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      price: 499,
      seatsAvailable: 100,
    });
    expect(new Date(e.date).getTime()).toBeGreaterThan(Date.now());
  });

  it('normalises the event code (trimmed, upper-case)', () => {
    expect(service.create(validEvent({ code: '  rock-01 ' })).code).toBe('ROCK-01');
  });

  it.each([
    ['empty name', { name: ' ' }],
    ['empty venue', { venue: '' }],
    ['empty code', { code: '  ' }],
    ['empty category', { category: '' }],
    ['unparseable date', { date: 'tomorrow-ish' }],
    ['date in the past', { date: daysFromNow(-1) }],
    ['negative price', { price: -1 }],
    ['non-numeric price', { price: 'free' }],
    ['negative seats', { seatsAvailable: -1 }],
    ['fractional seats', { seatsAvailable: 2.5 }],
  ])('rejects %s with 400', (_label, over) => {
    expect(() => service.create(validEvent(over))).toThrow(expect.objectContaining({ status: 400 }));
  });

  it('allows a free event (price 0)', () => {
    expect(service.create(validEvent({ price: 0 })).price).toBe(0);
  });

  it('lists events soonest first', () => {
    service.create(validEvent({ name: 'Later', date: daysFromNow(20) }));
    service.create(validEvent({ name: 'Sooner', date: daysFromNow(5) }));
    expect(service.list().map((e) => e.name)).toEqual(['Sooner', 'Later']);
  });

  it('gets one event by id, or 404', () => {
    const e = service.create(validEvent());
    expect(service.get(e.id).name).toBe('Rock Night');
    expect(() => service.get(9999)).toThrow(expect.objectContaining({ status: 404 }));
  });
});
