import request from 'supertest';
import { createApp } from '../../src/app';
import { createTestDb } from '../helpers';

describe('GET /health', () => {
  it('returns 200 and { status: "ok" }', async () => {
    const ctx = createTestDb();
    const res = await request(createApp({ db: ctx.db, jwtSecret: 'test-secret' })).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
    ctx.cleanup();
  });
});
