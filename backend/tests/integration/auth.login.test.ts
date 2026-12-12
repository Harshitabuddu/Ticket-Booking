import request from 'supertest';
import { createApp } from '../../src/app';
import { createTestDb } from '../helpers';

describe('POST /api/auth/login', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let app: ReturnType<typeof createApp>;

  beforeEach(async () => {
    ctx = createTestDb();
    app = createApp({ db: ctx.db, jwtSecret: 'test-secret' });
    await request(app).post('/api/auth/register').send({ name: 'Asha', email: 'asha@example.com', password: 'password123' });
  });
  afterEach(() => ctx.cleanup());

  it('returns 200 with token and user for valid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: 'asha@example.com', role: 'user' });
  });

  it('returns 401 for bad credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'wrong-pass' });
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: expect.any(String) });
  });
});
