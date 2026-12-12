import { EventService } from '../../src/services/eventService';
import { createTestDb, validEvent } from '../helpers';

describe('EventService: unique event code', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let service: EventService;

  beforeEach(() => {
    ctx = createTestDb();
    service = new EventService(ctx.db);
  });
  afterEach(() => ctx.cleanup());

  it('rejects creating an event with an existing code (409, clear message)', () => {
    service.create(validEvent({ code: 'ROCK-01' }));
    expect(() => service.create(validEvent({ code: 'ROCK-01' }))).toThrow(
      expect.objectContaining({ status: 409, message: expect.stringContaining('ROCK-01') }),
    );
  });

  it('treats codes case-insensitively and ignores surrounding spaces', () => {
    service.create(validEvent({ code: 'ROCK-01' }));
    expect(() => service.create(validEvent({ code: ' rock-01 ' }))).toThrow(expect.objectContaining({ status: 409 }));
  });

  it('rejects updating an event to another event\'s code (409)', () => {
    service.create(validEvent({ code: 'A-1' }));
    const b = service.create(validEvent({ code: 'B-1' }));
    expect(() => service.update(b.id, { code: 'A-1' })).toThrow(expect.objectContaining({ status: 409 }));
    expect(service.get(b.id).code).toBe('B-1');
  });

  it('allows an update that keeps the event\'s own code', () => {
    const a = service.create(validEvent({ code: 'A-1' }));
    expect(service.update(a.id, { code: 'A-1', name: 'Renamed' }).name).toBe('Renamed');
  });
});
