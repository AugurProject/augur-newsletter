import { describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { db } from '../src/db/client';
import { campaigns, deliveries, subscribers } from '../src/db/schema';
import { SendError, setMailer, type Mailer } from '../src/lib/mailer';
import { finishCampaigns, MAX_ATTEMPTS, NotReadyError, processBatch, scheduleCampaign, sendTest, startDueCampaigns } from '../src/lib/sending';
import { fillSender, outbox } from './helpers';

function seed(statuses: ('confirmed' | 'pending' | 'unsubscribed')[] = ['confirmed', 'confirmed', 'pending']) {
  statuses.forEach((status, i) => db().insert(subscribers).values({ email: `s${i}@example.com`, status }).run());
  return db().insert(campaigns).values({ name: 'Q4', subject: 'What shipped', bodyMarkdown: '## Hello\n\nBody' }).returning().get().id;
}

describe('sending a campaign', () => {
  test('needs every sender detail before it can be scheduled', () => {
    const id = seed();
    expect(() => scheduleCampaign(id)).toThrow(NotReadyError);
  });

  test('goes to confirmed subscribers only, with one-click unsubscribe headers', async () => {
    fillSender();
    const id = seed();
    scheduleCampaign(id, new Date(Date.now() - 1000));
    expect(startDueCampaigns()).toBe(1);
    const r = await processBatch(10);
    expect(r.sent).toBe(2);
    finishCampaigns();
    expect(db().select().from(campaigns).where(eq(campaigns.id, id)).get()!.status).toBe('sent');
    const m = outbox()[0]!;
    expect(m.headers?.['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    expect(m.headers?.['List-Unsubscribe']).toMatch(/^<https:\/\/newsletter\.example\.test\/u\//);
    expect(m.html).toContain('1 Example Street');
    expect(m.html).toContain('https://www.example.test/privacy/');
    expect(m.html).toContain('<h2');
    expect(m.tags).toEqual({ campaign: String(id), subscriber: expect.any(String) });
  });

  test('skips someone who unsubscribed after the campaign started', async () => {
    fillSender();
    const id = seed(['confirmed']);
    scheduleCampaign(id, new Date(0));
    startDueCampaigns();
    db().update(subscribers).set({ status: 'unsubscribed' }).run();
    expect((await processBatch(10)).failed).toBe(1);
    expect(outbox()).toHaveLength(0);
  });

  test('retries throttling with backoff, then gives up', async () => {
    fillSender();
    seed(['confirmed']);
    scheduleCampaign(1, new Date(0));
    startDueCampaigns();
    setMailer({ send: async () => { throw new SendError('slow down', 'retry'); } } satisfies Mailer);
    let now = Date.now();
    for (let i = 1; i < MAX_ATTEMPTS; i++) {
      expect((await processBatch(10, new Date(now))).retried).toBe(1);
      now += 60_000 * 2 ** i;
    }
    expect((await processBatch(10, new Date(now))).failed).toBe(1);
    expect(db().select().from(deliveries).get()!.attempts).toBe(MAX_ATTEMPTS);
  });

  test('holds the campaign when SES pauses the account', async () => {
    fillSender();
    seed(['confirmed', 'confirmed']);
    scheduleCampaign(1, new Date(0));
    startDueCampaigns();
    setMailer({ send: async () => { throw new SendError('paused', 'pause'); } } satisfies Mailer);
    expect((await processBatch(10)).paused).toBe(true);
    expect(db().select().from(campaigns).get()!.status).toBe('paused');
    expect(db().select().from(deliveries).all().every((d) => d.status === 'queued')).toBe(true);
  });

  test('a test send works before sender details are complete', async () => {
    const id = seed([]);
    await sendTest(id, 'admin@example.com');
    expect(outbox()[0]).toMatchObject({ to: 'admin@example.com', subject: '[Test] What shipped' });
  });
});
