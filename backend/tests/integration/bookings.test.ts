import request from 'supertest';
import { createApp } from '../../src/app';
import { adminToken, bearer, createTestDb, userToken, validEvent } from '../helpers';

describe('booking endpoints', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let app: ReturnType<typeof createApp>;
  let admin: string;
  let alice: string;
  let bob: string;
  let eventId: number;

  beforeEach(async () => {
    ctx = createTestDb();
    app = createApp({ db: ctx.db, jwtSecret: 'test-secret' });
    admin = await adminToken(app, ctx.db);
    alice = await userToken(app, 'alice@example.com');
    bob = await userToken(app, 'bob@example.com');
    eventId = (await request(app).post('/api/events').set(bearer(admin)).send(validEvent({ capacity: 5, price: 100 }))).body.id;
  });
  afterEach(() => ctx.cleanup());

  const book = (token: string, quantity: unknown, id = eventId) =>
    request(app).post(`/api/events/${id}/bookings`).set(bearer(token)).send({ quantity });

  it('POST /api/events/:id/bookings creates a booking (201) and reduces availableSeats', async () => {
    const res = await book(alice, 2);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ eventId, quantity: 2, status: 'confirmed', totalPrice: 200 });
    const event = await request(app).get(`/api/events/${eventId}`).set(bearer(alice));
    expect(event.body.availableSeats).toBe(3);
  });

  it('requires authentication (401)', async () => {
    expect((await request(app).post(`/api/events/${eventId}/bookings`).send({ quantity: 1 })).status).toBe(401);
  });

  it('returns 409 when the event is sold out, 400 for a bad quantity, 404 for a missing event', async () => {
    await book(alice, 5);
    expect((await book(bob, 1)).status).toBe(409);
    expect((await book(bob, 0)).status).toBe(400);
    expect((await book(bob, 1, 9999)).status).toBe(404);
  });

  it('GET /api/bookings returns only the caller\'s bookings', async () => {
    await book(alice, 1);
    await book(bob, 2);
    const res = await request(app).get('/api/bookings').set(bearer(alice));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ quantity: 1, eventTitle: 'Rock Night' });
  });

  it('DELETE /api/bookings/:id cancels your own booking and frees seats', async () => {
    const { body } = await book(alice, 3);
    const res = await request(app).delete(`/api/bookings/${body.id}`).set(bearer(alice));
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
    const event = await request(app).get(`/api/events/${eventId}`).set(bearer(alice));
    expect(event.body.availableSeats).toBe(5);
  });

  it("DELETE on someone else's booking returns 404", async () => {
    const { body } = await book(alice, 1);
    expect((await request(app).delete(`/api/bookings/${body.id}`).set(bearer(bob))).status).toBe(404);
  });

  it('admin cannot delete an event that has bookings (409)', async () => {
    await book(alice, 1);
    expect((await request(app).delete(`/api/events/${eventId}`).set(bearer(admin))).status).toBe(409);
  });
});
