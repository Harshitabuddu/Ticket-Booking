import request from 'supertest';
import { createApp } from '../../src/app';
import { adminToken, bearer, createTestDb, daysFromNow, userToken, validEvent } from '../helpers';

describe('/api/events', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let app: ReturnType<typeof createApp>;
  let admin: string;
  let user: string;

  beforeEach(async () => {
    ctx = createTestDb();
    app = createApp({ db: ctx.db, jwtSecret: 'test-secret' });
    admin = await adminToken(app, ctx.db);
    user = await userToken(app);
  });
  afterEach(() => ctx.cleanup());

  it('admin can create an event (201)', async () => {
    const res = await request(app).post('/api/events').set(bearer(admin)).send(validEvent());
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: expect.any(Number), code: expect.any(String), name: 'Rock Night', category: 'concert', seatsAvailable: 100 });
  });

  it('a normal user cannot create an event (403)', async () => {
    expect((await request(app).post('/api/events').set(bearer(user)).send(validEvent())).status).toBe(403);
  });

  it('anonymous requests are rejected (401)', async () => {
    expect((await request(app).post('/api/events').send(validEvent())).status).toBe(401);
    expect((await request(app).get('/api/events')).status).toBe(401);
  });

  it('returns 400 for invalid event data', async () => {
    const res = await request(app).post('/api/events').set(bearer(admin)).send(validEvent({ seatsAvailable: -1 }));
    expect(res.status).toBe(400);
  });

  it('any logged-in user can list and fetch events', async () => {
    const created = await request(app).post('/api/events').set(bearer(admin)).send(validEvent());
    const list = await request(app).get('/api/events').set(bearer(user));
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
    const one = await request(app).get(`/api/events/${created.body.id}`).set(bearer(user));
    expect(one.body.name).toBe('Rock Night');
  });

  it('returns 404 for a missing event and 400 for a non-numeric id', async () => {
    expect((await request(app).get('/api/events/999').set(bearer(user))).status).toBe(404);
    expect((await request(app).get('/api/events/abc').set(bearer(user))).status).toBe(400);
  });

  it('admin can update (200) but a user cannot (403)', async () => {
    const { body } = await request(app).post('/api/events').set(bearer(admin)).send(validEvent());
    const ok = await request(app).put(`/api/events/${body.id}`).set(bearer(admin)).send({ name: 'Jazz' });
    expect(ok.status).toBe(200);
    expect(ok.body.name).toBe('Jazz');
    expect((await request(app).put(`/api/events/${body.id}`).set(bearer(user)).send({ name: 'x' })).status).toBe(403);
  });

  it('admin can delete (204) but a user cannot (403)', async () => {
    const { body } = await request(app).post('/api/events').set(bearer(admin)).send(validEvent());
    expect((await request(app).delete(`/api/events/${body.id}`).set(bearer(user))).status).toBe(403);
    expect((await request(app).delete(`/api/events/${body.id}`).set(bearer(admin))).status).toBe(204);
    expect((await request(app).get(`/api/events/${body.id}`).set(bearer(admin))).status).toBe(404);
  });
});

describe('/api/events unique code', () => {
  it('returns 409 when creating or updating to a duplicate code', async () => {
    const ctx = createTestDb();
    const app = createApp({ db: ctx.db, jwtSecret: 'test-secret' });
    const admin = await adminToken(app, ctx.db);
    await request(app).post('/api/events').set(bearer(admin)).send(validEvent({ code: 'DUP-1' }));
    const second = await request(app).post('/api/events').set(bearer(admin)).send(validEvent({ code: 'DUP-2' }));

    const dupCreate = await request(app).post('/api/events').set(bearer(admin)).send(validEvent({ code: 'DUP-1' }));
    expect(dupCreate.status).toBe(409);
    expect(dupCreate.body.error).toContain('DUP-1');

    const dupUpdate = await request(app).put(`/api/events/${second.body.id}`).set(bearer(admin)).send({ code: 'DUP-1' });
    expect(dupUpdate.status).toBe(409);
    ctx.cleanup();
  });
});

describe('GET /api/events/search', () => {
  it('filters events, is declared before /:id, requires login, and validates input', async () => {
    const ctx = createTestDb();
    const app = createApp({ db: ctx.db, jwtSecret: 'test-secret' });
    const admin = await adminToken(app, ctx.db);
    const user = await userToken(app);
    await request(app).post('/api/events').set(bearer(admin)).send(validEvent({ name: 'Rock Night', category: 'concert', price: 500 }));
    await request(app).post('/api/events').set(bearer(admin)).send(validEvent({ name: 'Cricket Final', category: 'sports', price: 1000 }));

    const hit = await request(app).get('/api/events/search?category=sports&maxPrice=2000').set(bearer(user));
    expect(hit.status).toBe(200);
    expect(hit.body.map((e: { name: string }) => e.name)).toEqual(['Cricket Final']);

    expect((await request(app).get('/api/events/search?name=rock').set(bearer(user))).body).toHaveLength(1);
    expect((await request(app).get('/api/events/search?minPrice=abc').set(bearer(user))).status).toBe(400);
    expect((await request(app).get('/api/events/search')).status).toBe(401);
    ctx.cleanup();
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('admin adds seats (200); user gets 403; bad input 400; unknown event 404', async () => {
    const ctx = createTestDb();
    const app = createApp({ db: ctx.db, jwtSecret: 'test-secret' });
    const admin = await adminToken(app, ctx.db);
    const user = await userToken(app);
    const { body } = await request(app).post('/api/events').set(bearer(admin)).send(validEvent({ seatsAvailable: 10 }));

    const ok = await request(app).post(`/api/events/${body.id}/add-seats`).set(bearer(admin)).send({ seats: 50 });
    expect(ok.status).toBe(200);
    expect(ok.body.seatsAvailable).toBe(60);

    expect((await request(app).post(`/api/events/${body.id}/add-seats`).set(bearer(user)).send({ seats: 5 })).status).toBe(403);
    expect((await request(app).post(`/api/events/${body.id}/add-seats`).set(bearer(admin)).send({ seats: 0 })).status).toBe(400);
    expect((await request(app).post('/api/events/999/add-seats').set(bearer(admin)).send({ seats: 5 })).status).toBe(404);
    ctx.cleanup();
  });
});
