import { describe, expect, test } from 'bun:test';
import { createSign, generateKeyPairSync } from 'node:crypto';
import { db } from '../src/db/client';
import { events, subscribers } from '../src/db/schema';
import { handleSnsPost, isSnsCertUrl, SOFT_BOUNCE_LIMIT, stringToSign, type SnsMessage } from '../src/lib/sns';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
const certUrl = 'https://sns.eu-west-1.amazonaws.com/SimpleNotificationService-test.pem';
const fetched: string[] = [];
const fakeFetch = async (url: string) => { fetched.push(url); return { ok: true, text: async () => pem }; };

function signed(partial: Partial<SnsMessage>): string {
  const m = {
    Type: 'Notification', MessageId: crypto.randomUUID(), TopicArn: process.env.SNS_TOPIC_ARN!, Message: '{}',
    Timestamp: new Date().toISOString(), SignatureVersion: '2', SigningCertURL: certUrl, Signature: '', ...partial,
  } as SnsMessage;
  m.Signature = createSign('RSA-SHA256').update(stringToSign(m)).sign(privateKey, 'base64');
  return JSON.stringify(m);
}

const ses = (event: object) => JSON.stringify({ mail: { messageId: 'm-1', tags: { campaign: ['7'] } }, ...event });

describe('SNS webhook', () => {
  test('only trusts SNS certificate hosts', () => {
    expect(isSnsCertUrl(certUrl)).toBe(true);
    expect(isSnsCertUrl('https://evil.example.com/sns.amazonaws.com.pem')).toBe(false);
    expect(isSnsCertUrl('http://sns.eu-west-1.amazonaws.com/x.pem')).toBe(false);
  });

  test('rejects a tampered message and a foreign topic', async () => {
    const body = JSON.parse(signed({ Message: ses({ eventType: 'Delivery' }) }));
    body.Message = ses({ eventType: 'Complaint' });
    expect((await handleSnsPost(JSON.stringify(body), fakeFetch)).status).toBe(403);
    expect((await handleSnsPost(signed({ TopicArn: 'arn:aws:sns:eu-west-1:1:other' }), fakeFetch)).status).toBe(403);
  });

  test('confirms the subscription by visiting SubscribeURL', async () => {
    const url = 'https://sns.eu-west-1.amazonaws.com/?Action=ConfirmSubscription&Token=t';
    const r = await handleSnsPost(signed({ Type: 'SubscriptionConfirmation', SubscribeURL: url, Token: 't' }), fakeFetch);
    expect(r.status).toBe(200);
    expect(fetched).toContain(url);
  });

  test('suppresses hard bounces and complaints; soft bounces after repeats', async () => {
    for (const email of ['hard@example.com', 'spam@example.com', 'soft@example.com']) {
      db().insert(subscribers).values({ email, status: 'confirmed' }).run();
    }
    const post = (event: object) => handleSnsPost(signed({ Message: ses(event) }), fakeFetch);
    await post({ eventType: 'Bounce', bounce: { bounceType: 'Permanent', bouncedRecipients: [{ emailAddress: 'Hard@example.com' }] } });
    await post({ eventType: 'Complaint', complaint: { complainedRecipients: [{ emailAddress: 'spam@example.com' }] } });
    for (let i = 0; i < SOFT_BOUNCE_LIMIT; i++) {
      await post({ eventType: 'Bounce', bounce: { bounceType: 'Transient', bouncedRecipients: [{ emailAddress: 'soft@example.com' }] } });
    }
    const byEmail = Object.fromEntries(db().select().from(subscribers).all().map((s) => [s.email, s.status]));
    expect(byEmail).toEqual({ 'hard@example.com': 'bounced', 'spam@example.com': 'complained', 'soft@example.com': 'bounced' });
    expect(db().select().from(events).all().every((e) => e.campaignId === 7)).toBe(true);
  });
});
