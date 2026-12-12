import { EventService } from '../../src/services/eventService';
import { createTestDb, daysFromNow, validEvent } from '../helpers';

describe('EventService: upcoming list and search', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let service: EventService;

  beforeEach(() => {
    ctx = createTestDb();
    service = new EventService(ctx.db);
    service.create(validEvent({ name: 'Rock Night', venue: 'City Arena', category: 'concert', price: 500, date: daysFromNow(5) }));
    service.create(validEvent({ name: 'Jazz Evening', venue: 'Blue Hall', category: 'concert', price: 300, date: daysFromNow(15) }));
    service.create(validEvent({ name: 'Cricket Final', venue: 'City Stadium', category: 'sports', price: 1000, date: daysFromNow(25) }));
  });
  afterEach(() => ctx.cleanup());

  const names = (r: { name: string }[]) => r.map((e) => e.name);

  it('list() only returns upcoming events, but get() still finds a past one', () => {
    const past = new EventService(ctx.db, () => new Date(Date.now() - 30 * 24 * 3600 * 1000)).create(
      validEvent({ name: 'Old Gig', date: daysFromNow(-5) }),
    );
    expect(names(service.list())).not.toContain('Old Gig');
    expect(service.get(past.id).name).toBe('Old Gig');
  });

  it('search with no filters returns all upcoming events, soonest first', () => {
    expect(names(service.search({}))).toEqual(['Rock Night', 'Jazz Evening', 'Cricket Final']);
  });

  it('search never returns past events', () => {
    new EventService(ctx.db, () => new Date(Date.now() - 30 * 24 * 3600 * 1000)).create(
      validEvent({ name: 'Old Gig', date: daysFromNow(-5) }),
    );
    expect(names(service.search({ name: 'gig' }))).toEqual([]);
  });

  it('matches name and venue by case-insensitive partial text', () => {
    expect(names(service.search({ name: 'ROCK' }))).toEqual(['Rock Night']);
    expect(names(service.search({ venue: 'city' }))).toEqual(['Rock Night', 'Cricket Final']);
  });

  it('treats % and _ in text filters literally', () => {
    expect(service.search({ name: '%' })).toEqual([]);
  });

  it('filters by category (case-insensitive, exact)', () => {
    expect(names(service.search({ category: 'Sports' }))).toEqual(['Cricket Final']);
    expect(service.search({ category: 'sport' })).toEqual([]);
  });

  it('filters by price range, inclusive', () => {
    expect(names(service.search({ minPrice: '300', maxPrice: '500' }))).toEqual(['Rock Night', 'Jazz Evening']);
    expect(names(service.search({ minPrice: 600 }))).toEqual(['Cricket Final']);
  });

  it('filters by date range, inclusive, and a date-only "to" covers that whole day', () => {
    const day = (n: number) => daysFromNow(n).slice(0, 10);
    expect(names(service.search({ dateFrom: day(10), dateTo: day(20) }))).toEqual(['Jazz Evening']);
    expect(names(service.search({ dateTo: day(5) }))).toEqual(['Rock Night']);
  });

  it('combines filters with AND', () => {
    expect(names(service.search({ category: 'concert', maxPrice: '400' }))).toEqual(['Jazz Evening']);
  });

  it.each([
    ['minPrice', 'cheap'],
    ['maxPrice', '-5'],
    ['dateFrom', 'soon'],
    ['dateTo', '31/12/2030'],
  ])('rejects an invalid %s (%s) with 400', (key, value) => {
    expect(() => service.search({ [key]: value })).toThrow(expect.objectContaining({ status: 400 }));
  });

  it('rejects a price range where min is above max, and a date range where from is after to', () => {
    expect(() => service.search({ minPrice: '500', maxPrice: '100' })).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => service.search({ dateFrom: daysFromNow(9), dateTo: daysFromNow(3) })).toThrow(expect.objectContaining({ status: 400 }));
  });
});
