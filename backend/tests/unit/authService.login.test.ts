import jwt from 'jsonwebtoken';
import { AuthService } from '../../src/services/authService';
import { createTestDb } from '../helpers';

describe('AuthService.login and ensureAdmin', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let service: AuthService;

  beforeEach(async () => {
    ctx = createTestDb();
    service = new AuthService(ctx.db, 'test-secret');
    await service.register({ name: 'Asha', email: 'asha@example.com', password: 'password123' });
  });
  afterEach(() => ctx.cleanup());

  it('returns a signed JWT carrying the user id and role, plus the public user', async () => {
    const { token, user } = await service.login('asha@example.com', 'password123');
    const payload = jwt.verify(token, 'test-secret') as any;
    expect(payload.sub).toBe(String(user.id));
    expect(payload.role).toBe('user');
    expect(user).toEqual({ id: expect.any(Number), name: 'Asha', email: 'asha@example.com', role: 'user' });
  });

  it('is case-insensitive on email', async () => {
    await expect(service.login('ASHA@example.com', 'password123')).resolves.toHaveProperty('token');
  });

  it('rejects a wrong password with 401', async () => {
    await expect(service.login('asha@example.com', 'wrong-password')).rejects.toMatchObject({ status: 401 });
  });

  it('rejects an unknown email with the same 401 (no user enumeration)', async () => {
    const unknown = await service.login('who@example.com', 'password123').catch((e) => e);
    const wrong = await service.login('asha@example.com', 'nope-nope-nope').catch((e) => e);
    expect(unknown.status).toBe(401);
    expect(unknown.message).toBe(wrong.message);
  });

  it('ensureAdmin creates an admin who can log in, and is idempotent', async () => {
    await service.ensureAdmin({ name: 'Admin', email: 'admin@example.com', password: 'adminpass123' });
    await service.ensureAdmin({ name: 'Admin', email: 'admin@example.com', password: 'adminpass123' });
    const { user } = await service.login('admin@example.com', 'adminpass123');
    expect(user.role).toBe('admin');
    const count = ctx.db.prepare("SELECT COUNT(*) c FROM users WHERE email = 'admin@example.com'").get() as any;
    expect(count.c).toBe(1);
  });
});
