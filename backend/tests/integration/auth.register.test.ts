import request from 'supertest';
import { createApp } from '../../src/app';
import { createTestDb } from '../helpers';

describe('POST /api/auth/register', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    ctx = createTestDb();
    app = createApp({ db: ctx.db, jwtSecret: 'test-secret' });
  });
  afterEach(() => ctx.cleanup());

  const body = { name: 'Asha', email: 'asha@example.com', password: 'password123' };

  it('returns 201 with the new user (no password)', async () => {
    const res = await request(app).post('/api/auth/register').send(body);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(Number), name: 'Asha', email: 'asha@example.com', role: 'user' });
  });

  it('ignores a client-supplied role: nobody can self-register as admin', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...body, role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.role).toBe('user');
  });

  it('returns 400 with an error message for invalid input', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...body, email: 'nope' });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: expect.any(String) });
  });

  it('returns 409 for a duplicate email', async () => {
    await request(app).post('/api/auth/register').send(body);
    const res = await request(app).post('/api/auth/register').send(body);
    expect(res.status).toBe(409);
  });
});
