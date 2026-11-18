import { describe, expect, test } from 'bun:test';
import { addAdmin, rateLimiter, SESSION_MAX_AGE_MS, sessionAdmin, signIn, signOut } from '../src/lib/auth';

describe('admin sign-in', () => {
  test('right password gives a session that expires and can be ended', async () => {
    await addAdmin('Admin@example.com', 'a-long-password');
    expect(await signIn('admin@example.com', 'wrong-password')).toBeNull();
    const s = (await signIn('admin@example.com', 'a-long-password'))!;
    expect(sessionAdmin(s.token)?.email).toBe('admin@example.com');
    expect(sessionAdmin(s.token, Date.now() + SESSION_MAX_AGE_MS + 1)).toBeNull();
    signOut(s.token);
    expect(sessionAdmin(s.token)).toBeNull();
  });

  test('short passwords are refused', async () => {
    expect(addAdmin('a@example.com', 'short')).rejects.toThrow();
  });

  test('rate limiter', () => {
    const limit = rateLimiter(2, 1000);
    expect([limit('ip', 0), limit('ip', 1), limit('ip', 2), limit('ip', 1001)]).toEqual([true, true, false, true]);
  });
});
