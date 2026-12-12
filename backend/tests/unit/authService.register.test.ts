import { AuthService } from '../../src/services/authService';
import { createTestDb } from '../helpers';

describe('AuthService.register', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let service: AuthService;

  beforeEach(() => {
    ctx = createTestDb();
    service = new AuthService(ctx.db, 'test-secret');
  });
  afterEach(() => ctx.cleanup());

  const valid = { name: 'Asha', email: 'asha@example.com', password: 'password123' };

  it('creates a user with role "user" and no password in the result', async () => {
    const user = await service.register(valid);
    expect(user).toEqual({ id: expect.any(Number), name: 'Asha', email: 'asha@example.com', role: 'user' });
    expect(user).not.toHaveProperty('password');
  });

  it('stores a hashed password, never the plain one', async () => {
    await service.register(valid);
    const row = ctx.db.prepare('SELECT password_hash FROM users WHERE email = ?').get(valid.email) as any;
    expect(row.password_hash).not.toBe(valid.password);
    expect(row.password_hash.length).toBeGreaterThan(20);
  });

  it('treats emails case-insensitively when rejecting duplicates (409)', async () => {
    await service.register(valid);
    await expect(service.register({ ...valid, email: 'ASHA@example.com' })).rejects.toMatchObject({ status: 409 });
  });

  it.each([
    ['missing name', { ...valid, name: '' }],
    ['invalid email', { ...valid, email: 'not-an-email' }],
    ['short password', { ...valid, password: 'short' }],
  ])('rejects %s with 400', async (_label, input) => {
    await expect(service.register(input)).rejects.toMatchObject({ status: 400 });
  });
});
