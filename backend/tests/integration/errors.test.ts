import request from 'supertest';
import { createApp } from '../../src/app';
import { createTestDb } from '../helpers';

describe('error handling', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let app: ReturnType<typeof createApp>;
  beforeEach(() => {
    ctx = createTestDb();
    app = createApp({ db: ctx.db, jwtSecret: 'test-secret' });
  });
  afterEach(() => ctx.cleanup());

  it('returns 400 (not 500) for malformed JSON bodies', async () => {
    const res = await request(app).post('/api/auth/register').set('Content-Type', 'application/json').send('{"name": ');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Malformed JSON body' });
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found' });
  });
});
