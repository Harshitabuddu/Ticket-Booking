import { EventService } from '../../src/services/eventService';
import { createTestDb, validEvent, daysFromNow } from '../helpers';

describe('EventService update/delete', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let service: EventService;

  beforeEach(() => {
    ctx = createTestDb();
    service = new EventService(ctx.db);
  });
  afterEach(() => ctx.cleanup());

  it('updates only the supplied fields', () => {
    const e = service.create(validEvent());
    const updated = service.update(e.id, { name: 'Jazz Night', price: 250, category: 'theatre' });
    expect(updated).toMatchObject({ id: e.id, name: 'Jazz Night', price: 250, category: 'theatre', venue: 'City Arena', seatsAvailable: 100 });
    expect(service.get(e.id).name).toBe('Jazz Night');
  });

  it('applies the same validation rules on update', () => {
    const e = service.create(validEvent());
    expect(() => service.update(e.id, { date: daysFromNow(-2) })).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => service.update(e.id, { price: -5 })).toThrow(expect.objectContaining({ status: 400 }));
  });

  it('returns 404 when updating or deleting a missing event', () => {
    expect(() => service.update(999, { name: 'x' })).toThrow(expect.objectContaining({ status: 404 }));
    expect(() => service.delete(999)).toThrow(expect.objectContaining({ status: 404 }));
  });

  it('deletes an event', () => {
    const e = service.create(validEvent());
    service.delete(e.id);
    expect(() => service.get(e.id)).toThrow(expect.objectContaining({ status: 404 }));
  });
});
