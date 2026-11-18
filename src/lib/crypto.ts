import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { env } from '../env';

export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
export const randomToken = () => randomBytes(32).toString('base64url');
export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export const emailHash = (email: string) => sha256(normalizeEmail(email));

export type LinkPurpose = 'confirm' | 'unsubscribe';

const sign = (payload: string) => createHmac('sha256', env().APP_SECRET).update(payload).digest('base64url');

/** A link token: `<subscriberId>.<issuedAtSeconds>.<signature>`, bound to one purpose. */
export function makeLinkToken(purpose: LinkPurpose, subscriberId: number, issuedAt = Date.now()): string {
  const body = `${subscriberId}.${Math.floor(issuedAt / 1000)}`;
  return `${body}.${sign(`${purpose}.${body}`)}`;
}

export type LinkCheck = { ok: true; subscriberId: number; issuedAt: number } | { ok: false; reason: 'invalid' | 'expired' };

export function readLinkToken(purpose: LinkPurpose, token: string, maxAgeMs?: number, now = Date.now()): LinkCheck {
  const [id, issued, signature] = token.split('.');
  if (!id || !issued || !signature || !/^\d+$/.test(id) || !/^\d+$/.test(issued)) return { ok: false, reason: 'invalid' };
  const expected = Buffer.from(sign(`${purpose}.${id}.${issued}`));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { ok: false, reason: 'invalid' };
  const issuedAt = Number(issued) * 1000;
  if (maxAgeMs !== undefined && now - issuedAt > maxAgeMs) return { ok: false, reason: 'expired' };
  return { ok: true, subscriberId: Number(id), issuedAt };
}
