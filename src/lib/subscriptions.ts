import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { subscribers, suppressions } from '../db/schema';
import { env } from '../env';
import { renderConfirm } from '../emails/render';
import { emailHash, makeLinkToken, normalizeEmail, readLinkToken } from './crypto';
import { getMailer } from './mailer';
import { getSender } from './settings';

export const CONFIRM_LINK_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** Shared with the augur.net form: both sides accept the same addresses. */
export const isEmail = (value: string) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const confirmUrl = (id: number) => `${env().MANAGER_URL}/c/${makeLinkToken('confirm', id)}`;
export const unsubscribeUrl = (id: number) => `${env().MANAGER_URL}/u/${makeLinkToken('unsubscribe', id)}`;

/** The result never says whether the address was already on the list, so the form can't be used to probe it. */
export type SubscribeResult = 'subscribed' | 'invalid';

export async function subscribe(rawEmail: string, source = 'augur.net form'): Promise<SubscribeResult> {
  const email = normalizeEmail(rawEmail);
  if (!isEmail(email)) return 'invalid';
  const blocked = db().select().from(suppressions).where(eq(suppressions.emailHash, emailHash(email))).get();
  if (blocked) return 'subscribed';

  const sender = getSender();
  const existing = db().select().from(subscribers).where(eq(subscribers.email, email)).get();
  // Confirmed, bounced and complained addresses get no new email. Someone who unsubscribed can opt in again.
  if (existing && existing.status !== 'pending' && existing.status !== 'unsubscribed') return 'subscribed';

  const row = existing
    ? db().update(subscribers).set({ status: 'pending', consentVersion: sender.consentVersion || null })
      .where(eq(subscribers.id, existing.id)).returning().get()
    : db().insert(subscribers).values({ email, source, consentVersion: sender.consentVersion || null }).returning().get();

  const { html, text } = await renderConfirm({
    email, confirmUrl: confirmUrl(row.id), postalAddress: sender.postalAddress, privacyUrl: sender.privacyUrl,
  });
  await getMailer().send({
    from: `${sender.fromName} <${sender.fromAddress}>`,
    to: email,
    replyTo: sender.replyTo || undefined,
    subject: 'Confirm your Augur newsletter subscription',
    html,
    text,
    tags: { kind: 'confirm', subscriber: String(row.id) },
  });
  return 'subscribed';
}

/** `used`: the link worked before (or the address has since unsubscribed); it never signs anyone up again. */
export type ConfirmResult = 'confirmed' | 'used' | 'expired' | 'invalid';

export function confirm(token: string, now = Date.now()): ConfirmResult {
  const check = readLinkToken('confirm', token, CONFIRM_LINK_MAX_AGE_MS, now);
  if (!check.ok) return check.reason;
  const row = db().select().from(subscribers).where(eq(subscribers.id, check.subscriberId)).get();
  if (!row) return 'invalid';
  if (row.status === 'confirmed' || row.status === 'unsubscribed') return 'used';
  if (row.status !== 'pending') return 'invalid';
  db().update(subscribers).set({ status: 'confirmed', confirmedAt: new Date(now) }).where(eq(subscribers.id, row.id)).run();
  return 'confirmed';
}

export type UnsubscribeResult = 'unsubscribed' | 'already' | 'invalid';

function unsubscribeTarget(token: string) {
  const check = readLinkToken('unsubscribe', token);
  if (!check.ok) return undefined;
  return db().select().from(subscribers).where(eq(subscribers.id, check.subscriberId)).get();
}

/** What the footer link would do, without changing anything: decides which augur.net page opens. */
export function checkUnsubscribe(token: string): 'ask' | 'already' | 'invalid' {
  const row = unsubscribeTarget(token);
  if (!row) return 'invalid';
  return row.status === 'confirmed' || row.status === 'pending' ? 'ask' : 'already';
}

export function unsubscribe(token: string, now = Date.now()): UnsubscribeResult {
  const row = unsubscribeTarget(token);
  if (!row) return 'invalid';
  if (row.status !== 'confirmed' && row.status !== 'pending') return 'already';
  db().update(subscribers).set({ status: 'unsubscribed', unsubscribedAt: new Date(now) }).where(eq(subscribers.id, row.id)).run();
  return 'unsubscribed';
}

/** Deletes a subscriber's data and keeps only a hash of the address, so it is never mailed again. */
export function deleteSubscriberData(id: number) {
  const row = db().select().from(subscribers).where(eq(subscribers.id, id)).get();
  if (!row) return false;
  db().transaction((tx) => {
    tx.insert(suppressions).values({ emailHash: emailHash(row.email), reason: 'data deleted' }).onConflictDoNothing().run();
    tx.delete(subscribers).where(eq(subscribers.id, id)).run();
  });
  return true;
}
