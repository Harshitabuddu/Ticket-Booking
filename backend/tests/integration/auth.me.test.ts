import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createTestDb } from '../helpers';

describe('GET /api/auth/me (authentication middleware)', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let app: ReturnType<typeof createApp>;
  let token: string;

  beforeEach(async () => {
    ctx = createTestDb();
    app = createApp({ db: ctx.db, jwtSecret: 'test-secret' });
    await request(app).post('/api/auth/register').send({ name: 'Asha', email: 'asha@example.com', password: 'password123' });
    token = (await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'password123' })).body.token;
  });
  afterEach(() => ctx.cleanup());

  it('returns the current user for a valid token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ email: 'asha@example.com', role: 'user' });
  });

  it('returns 401 without a token', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
  });

  it('returns 401 for a malformed token', async () => {
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage')).status).toBe(401);
  });

  it('returns 401 for a token signed with a different secret', async () => {
    const forged = jwt.sign({ role: 'admin' }, 'other-secret', { subject: '1' });
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`)).status).toBe(401);
  });
});
