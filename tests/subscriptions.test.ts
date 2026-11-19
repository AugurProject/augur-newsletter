import { describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { db } from '../src/db/client';
import { subscribers } from '../src/db/schema';
import { makeLinkToken, readLinkToken } from '../src/lib/crypto';
import { checkUnsubscribe, CONFIRM_LINK_MAX_AGE_MS, confirm, deleteSubscriberData, subscribe, unsubscribe } from '../src/lib/subscriptions';
import { fillSender, linkToken, outbox } from './helpers';

const status = (email: string) => db().select().from(subscribers).where(eq(subscribers.email, email)).get()?.status;

describe('link tokens', () => {
  test('round-trip, and are bound to their purpose', () => {
    const t = makeLinkToken('confirm', 42);
    expect(readLinkToken('confirm', t)).toMatchObject({ ok: true, subscriberId: 42 });
    expect(readLinkToken('unsubscribe', t)).toEqual({ ok: false, reason: 'invalid' });
    expect(readLinkToken('confirm', t.replace(/.$/, (c) => (c === 'a' ? 'b' : 'a')))).toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('double opt-in', () => {
  test('subscribe sends one confirmation; confirming activates the address', async () => {
    fillSender();
    expect(await subscribe('  Reader@Example.com ')).toBe('subscribed');
    expect(status('reader@example.com')).toBe('pending');
    expect(outbox()).toHaveLength(1);
    expect(outbox()[0]!.html).toContain('reader@example.com');
    expect(confirm(linkToken(outbox()[0]!.html, 'c'))).toBe('confirmed');
    expect(status('reader@example.com')).toBe('confirmed');
  });

  test('a confirmed address is not told apart and gets no new email', async () => {
    await subscribe('a@example.com');
    const token = linkToken(outbox()[0]!.html, 'c');
    expect(confirm(token)).toBe('confirmed');
    expect(confirm(token)).toBe('used');
    expect(await subscribe('a@example.com')).toBe('subscribed');
    expect(outbox()).toHaveLength(1);
  });

  test('invalid addresses and expired links', async () => {
    expect(await subscribe('not-an-email')).toBe('invalid');
    await subscribe('b@example.com');
    const token = linkToken(outbox()[0]!.html, 'c');
    expect(confirm(token, Date.now() + CONFIRM_LINK_MAX_AGE_MS + 60_000)).toBe('expired');
    expect(confirm('1.2.nope')).toBe('invalid');
  });

  test('unsubscribe, then opting in again works', async () => {
    await subscribe('c@example.com');
    const id = db().select().from(subscribers).get()!.id;
    confirm(linkToken(outbox()[0]!.html, 'c'));
    const unsub = makeLinkToken('unsubscribe', id);
    expect(checkUnsubscribe(unsub)).toBe('ask');
    expect(unsubscribe(unsub)).toBe('unsubscribed');
    expect(status('c@example.com')).toBe('unsubscribed');
    expect(checkUnsubscribe(unsub)).toBe('already');
    expect(unsubscribe(unsub)).toBe('already');
    expect(checkUnsubscribe('1.2.nope')).toBe('invalid');
    await subscribe('c@example.com');
    expect(status('c@example.com')).toBe('pending');
  });

  test('deleted data stays suppressed', async () => {
    await subscribe('d@example.com');
    const id = db().select().from(subscribers).get()!.id;
    expect(deleteSubscriberData(id)).toBe(true);
    expect(await subscribe('d@example.com')).toBe('subscribed');
    expect(status('d@example.com')).toBeUndefined();
    expect(outbox()).toHaveLength(1);
  });
});
