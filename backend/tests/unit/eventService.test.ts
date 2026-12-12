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

  it('creates an event', () => {
    const e = service.create(validEvent());
    expect(e).toMatchObject({ id: expect.any(Number), title: 'Rock Night', venue: 'City Arena', price: 499, capacity: 100 });
  });

  it.each([
    ['empty title', { title: ' ' }],
    ['empty venue', { venue: '' }],
    ['unparseable date', { date: 'tomorrow-ish' }],
    ['date in the past', { date: daysFromNow(-1) }],
    ['negative price', { price: -1 }],
    ['non-numeric price', { price: 'free' }],
    ['zero capacity', { capacity: 0 }],
    ['fractional capacity', { capacity: 2.5 }],
  ])('rejects %s with 400', (_label, over) => {
    expect(() => service.create(validEvent(over))).toThrow(expect.objectContaining({ status: 400 }));
  });

  it('allows a free event (price 0)', () => {
    expect(service.create(validEvent({ price: 0 })).price).toBe(0);
  });

  it('lists events soonest first', () => {
    service.create(validEvent({ title: 'Later', date: daysFromNow(20) }));
    service.create(validEvent({ title: 'Sooner', date: daysFromNow(5) }));
    expect(service.list().map((e) => e.title)).toEqual(['Sooner', 'Later']);
  });

  it('gets one event by id, or 404', () => {
    const e = service.create(validEvent());
    expect(service.get(e.id).title).toBe('Rock Night');
    expect(() => service.get(9999)).toThrow(expect.objectContaining({ status: 404 }));
  });
});
