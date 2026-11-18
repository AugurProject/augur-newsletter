import { createVerify } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { events, subscribers } from '../db/schema';
import { env } from '../env';
import { normalizeEmail } from './crypto';

export type SnsMessage = {
  Type: 'Notification' | 'SubscriptionConfirmation' | 'UnsubscribeConfirmation';
  MessageId: string;
  TopicArn: string;
  Message: string;
  Timestamp: string;
  SignatureVersion: '1' | '2';
  Signature: string;
  SigningCertURL: string;
  Subject?: string;
  SubscribeURL?: string;
  Token?: string;
};

type Fetch = (url: string) => Promise<{ ok: boolean; text(): Promise<string> }>;

const certCache = new Map<string, string>();

/** Only certificates served by SNS itself are trusted. */
export function isSnsCertUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && /^sns\.[a-z0-9-]+\.amazonaws\.com(\.cn)?$/.test(u.hostname) && u.pathname.endsWith('.pem');
  } catch {
    return false;
  }
}

export function stringToSign(m: SnsMessage): string {
  const keys = m.Type === 'Notification'
    ? ['Message', 'MessageId', ...(m.Subject !== undefined ? ['Subject'] : []), 'Timestamp', 'TopicArn', 'Type']
    : ['Message', 'MessageId', 'SubscribeURL', 'Timestamp', 'Token', 'TopicArn', 'Type'];
  return keys.map((k) => `${k}\n${m[k as keyof SnsMessage] ?? ''}\n`).join('');
}

/** Checks the message signature against the SNS signing certificate. `fetchCert` is swapped in tests. */
export async function verifySnsMessage(m: SnsMessage, fetchCert: Fetch = fetch): Promise<boolean> {
  if (!m || !m.Signature || !isSnsCertUrl(m.SigningCertURL)) return false;
  if (m.SignatureVersion !== '1' && m.SignatureVersion !== '2') return false;
  let pem = certCache.get(m.SigningCertURL);
  if (!pem) {
    const res = await fetchCert(m.SigningCertURL);
    if (!res.ok) return false;
    pem = await res.text();
    certCache.set(m.SigningCertURL, pem);
  }
  const verifier = createVerify(m.SignatureVersion === '1' ? 'RSA-SHA1' : 'RSA-SHA256');
  verifier.update(stringToSign(m), 'utf8');
  try {
    return verifier.verify(pem, m.Signature, 'base64');
  } catch {
    return false;
  }
}

export const SOFT_BOUNCE_LIMIT = 3;

type SesEvent = {
  eventType?: string;
  notificationType?: string;
  mail?: { messageId?: string; tags?: Record<string, string[]> };
  bounce?: { bounceType?: string; bouncedRecipients?: { emailAddress: string; diagnosticCode?: string }[] };
  complaint?: { complainedRecipients?: { emailAddress: string }[] };
};

/** Records an SES event and suppresses the addresses it names. Returns the event type. */
export function handleSesEvent(raw: string): string {
  const e = JSON.parse(raw) as SesEvent;
  const type = e.eventType ?? e.notificationType ?? 'Unknown';
  const messageId = e.mail?.messageId ?? null;
  const campaignTag = e.mail?.tags?.campaign?.[0];
  const campaignId = campaignTag && /^\d+$/.test(campaignTag) ? Number(campaignTag) : null;

  const record = (email: string | null) =>
    db().insert(events).values({ type, email, sesMessageId: messageId, campaignId, detail: e }).run();

  if (type === 'Bounce') {
    const permanent = e.bounce?.bounceType === 'Permanent';
    for (const r of e.bounce?.bouncedRecipients ?? []) {
      const email = normalizeEmail(r.emailAddress);
      record(email);
      if (permanent) {
        db().update(subscribers).set({ status: 'bounced' }).where(eq(subscribers.email, email)).run();
      } else {
        db().update(subscribers).set({
          softBounces: sql`${subscribers.softBounces} + 1`,
          status: sql`CASE WHEN ${subscribers.softBounces} + 1 >= ${SOFT_BOUNCE_LIMIT} THEN 'bounced' ELSE ${subscribers.status} END`,
        }).where(eq(subscribers.email, email)).run();
      }
    }
  } else if (type === 'Complaint') {
    for (const r of e.complaint?.complainedRecipients ?? []) {
      const email = normalizeEmail(r.emailAddress);
      record(email);
      db().update(subscribers).set({ status: 'complained' }).where(eq(subscribers.email, email)).run();
    }
  } else {
    record(null);
  }
  return type;
}

/** The webhook's whole job, minus HTTP. */
export async function handleSnsPost(body: string, fetchUrl: Fetch = fetch): Promise<{ status: number; note: string }> {
  let m: SnsMessage;
  try {
    m = JSON.parse(body);
  } catch {
    return { status: 400, note: 'not json' };
  }
  const topic = env().SNS_TOPIC_ARN;
  if (!topic || m.TopicArn !== topic) return { status: 403, note: 'unexpected topic' };
  if (!(await verifySnsMessage(m, fetchUrl))) return { status: 403, note: 'bad signature' };

  if (m.Type === 'SubscriptionConfirmation') {
    if (!m.SubscribeURL || !isSnsSubscribeUrl(m.SubscribeURL)) return { status: 400, note: 'bad subscribe url' };
    const res = await fetchUrl(m.SubscribeURL);
    return { status: res.ok ? 200 : 502, note: 'subscription confirmed' };
  }
  if (m.Type === 'Notification') return { status: 200, note: handleSesEvent(m.Message) };
  return { status: 200, note: 'ignored' };
}

const isSnsSubscribeUrl = (url: string) => {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && /^sns\.[a-z0-9-]+\.amazonaws\.com(\.cn)?$/.test(u.hostname);
  } catch {
    return false;
  }
};
