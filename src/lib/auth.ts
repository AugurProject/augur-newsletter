import { eq, lt } from 'drizzle-orm';
import { db } from '../db/client';
import { admins, sessions } from '../db/schema';
import { normalizeEmail, randomToken, sha256 } from './crypto';

export const SESSION_COOKIE = 'nl_session';
export const SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;

/** Admins are added on the server only (`bun run admin:add`); there is no email reset by design. */
export async function addAdmin(email: string, password: string) {
  if (password.length < 12) throw new Error('Use a password of at least 12 characters');
  const passwordHash = await Bun.password.hash(password, { algorithm: 'argon2id' });
  return db().insert(admins).values({ email: normalizeEmail(email), passwordHash })
    .onConflictDoUpdate({ target: admins.email, set: { passwordHash } }).returning().get();
}

export async function signIn(email: string, password: string, now = Date.now()) {
  const admin = db().select().from(admins).where(eq(admins.email, normalizeEmail(email))).get();
  // Hash anyway when the admin is unknown, so timing doesn't reveal which emails exist.
  const ok = admin
    ? await Bun.password.verify(password, admin.passwordHash)
    : (await Bun.password.hash(password), false);
  if (!admin || !ok) return null;
  const token = randomToken();
  db().insert(sessions).values({ id: sha256(token), adminId: admin.id, expiresAt: new Date(now + SESSION_MAX_AGE_MS) }).run();
  return { token, admin };
}

export function sessionAdmin(token: string | undefined, now = Date.now()) {
  if (!token) return null;
  const row = db().select({ session: sessions, admin: admins }).from(sessions)
    .innerJoin(admins, eq(sessions.adminId, admins.id))
    .where(eq(sessions.id, sha256(token))).get();
  if (!row || row.session.expiresAt.getTime() <= now) return null;
  return { id: row.admin.id, email: row.admin.email };
}

export function signOut(token: string | undefined) {
  if (token) db().delete(sessions).where(eq(sessions.id, sha256(token))).run();
}

export function purgeExpiredSessions(now = Date.now()) {
  db().delete(sessions).where(lt(sessions.expiresAt, new Date(now))).run();
}

/** A small fixed-window limiter for sign-in and the public signup form. Per process, in memory. */
export function rateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (key: string, now = Date.now()) => {
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    entry.count++;
    return entry.count <= limit;
  };
}
