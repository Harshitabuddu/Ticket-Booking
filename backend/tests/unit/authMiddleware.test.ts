import { requireRole } from '../../src/middleware/auth';

function run(user: any, ...roles: ('user' | 'admin')[]) {
  const next = jest.fn();
  requireRole(...roles)({ user } as any, {} as any, next);
  return next.mock.calls[0][0];
}

describe('requireRole', () => {
  it('passes (no error) when the user has an allowed role', () => {
    expect(run({ id: 1, role: 'admin' }, 'admin')).toBeUndefined();
  });
  it('returns 403 when the role is not allowed', () => {
    expect(run({ id: 1, role: 'user' }, 'admin')).toMatchObject({ status: 403 });
  });
  it('returns 401 when nobody is authenticated', () => {
    expect(run(undefined, 'admin')).toMatchObject({ status: 401 });
  });
});
