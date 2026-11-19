import { and, eq, lte, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { campaigns, deliveries, subscribers } from '../db/schema';
import { renderNewsletter } from '../emails/render';
import { getMailer, SendError } from './mailer';
import { getSender, missingSenderFields } from './settings';
import { unsubscribeUrl } from './subscriptions';

export const MAX_ATTEMPTS = 5;

export class NotReadyError extends Error {}

/** Real sends need every sender detail; tests to an admin's own address do not. */
export function assertReadyToSend() {
  const missing = missingSenderFields();
  if (missing.length) throw new NotReadyError(`Fill in sender details first: ${missing.join(', ')}`);
}

/** Queues a campaign for `at` (now when omitted). The worker picks it up. */
export function scheduleCampaign(id: number, at = new Date()) {
  assertReadyToSend();
  db().update(campaigns).set({ status: 'scheduled', scheduledAt: at, updatedAt: new Date() })
    .where(and(eq(campaigns.id, id), eq(campaigns.status, 'draft'))).run();
}

async function messageFor(campaign: typeof campaigns.$inferSelect, subscriberId: number) {
  const sender = getSender();
  const unsubscribe = unsubscribeUrl(subscriberId);
  const { html, text } = await renderNewsletter({
    subject: campaign.subject,
    previewText: campaign.previewText,
    bodyMarkdown: campaign.bodyMarkdown,
    unsubscribeUrl: unsubscribe,
    postalAddress: sender.postalAddress,
    privacyUrl: sender.privacyUrl,
  });
  return {
    from: `${sender.fromName} <${sender.fromAddress}>`,
    replyTo: sender.replyTo || undefined,
    subject: campaign.subject,
    html,
    text,
    headers: {
      // Gmail and Yahoo require one-click unsubscribe from bulk senders.
      'List-Unsubscribe': `<${unsubscribe}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
    tags: { campaign: String(campaign.id), subscriber: String(subscriberId) },
  };
}

export async function sendTest(campaignId: number, to: string) {
  const campaign = db().select().from(campaigns).where(eq(campaigns.id, campaignId)).get();
  if (!campaign) throw new Error('No such campaign');
  const m = await messageFor(campaign, 0);
  return getMailer().send({ ...m, to, subject: `[Test] ${m.subject}`, tags: { kind: 'test', campaign: String(campaign.id) } });
}

/** Turns due scheduled campaigns into queued deliveries, one per confirmed subscriber. */
export function startDueCampaigns(now = new Date()) {
  if (missingSenderFields().length) return 0;
  const due = db().select().from(campaigns)
    .where(and(eq(campaigns.status, 'scheduled'), lte(campaigns.scheduledAt, now))).all();
  for (const c of due) {
    db().transaction((tx) => {
      tx.run(sql`INSERT OR IGNORE INTO deliveries (campaign_id, subscriber_id, next_attempt_at)
        SELECT ${c.id}, id, ${now.getTime()} FROM subscribers WHERE status = 'confirmed'`);
      tx.update(campaigns).set({ status: 'sending', startedAt: now, updatedAt: now }).where(eq(campaigns.id, c.id)).run();
    });
  }
  return due.length;
}

export type BatchResult = { sent: number; retried: number; failed: number; paused: boolean };

/** Sends up to `limit` queued messages. The worker calls this once a second at the account's rate. */
export async function processBatch(limit: number, now = new Date()): Promise<BatchResult> {
  const result: BatchResult = { sent: 0, retried: 0, failed: 0, paused: false };
  const rows = db().select({ delivery: deliveries, campaign: campaigns, subscriber: subscribers })
    .from(deliveries)
    .innerJoin(campaigns, eq(deliveries.campaignId, campaigns.id))
    .innerJoin(subscribers, eq(deliveries.subscriberId, subscribers.id))
    .where(and(eq(deliveries.status, 'queued'), eq(campaigns.status, 'sending'), lte(deliveries.nextAttemptAt, now)))
    .limit(limit).all();

  for (const { delivery, campaign, subscriber } of rows) {
    if (subscriber.status !== 'confirmed') {
      db().update(deliveries).set({ status: 'failed', error: `skipped: ${subscriber.status}` }).where(eq(deliveries.id, delivery.id)).run();
      result.failed++;
      continue;
    }
    try {
      const m = await messageFor(campaign, subscriber.id);
      const { messageId } = await getMailer().send({ ...m, to: subscriber.email });
      db().update(deliveries).set({ status: 'sent', sesMessageId: messageId, sentAt: new Date(), attempts: delivery.attempts + 1 })
        .where(eq(deliveries.id, delivery.id)).run();
      result.sent++;
    } catch (error) {
      const e = error instanceof SendError ? error : new SendError(String(error), 'retry');
      const attempts = delivery.attempts + 1;
      if (e.kind === 'pause') {
        // SES stopped the account: hold the whole campaign, leave this message queued.
        db().update(campaigns).set({ status: 'paused', updatedAt: new Date() }).where(eq(campaigns.id, campaign.id)).run();
        result.paused = true;
        break;
      }
      if (e.kind === 'retry' && attempts < MAX_ATTEMPTS) {
        const backoff = 60_000 * 2 ** (attempts - 1);
        db().update(deliveries).set({ attempts, error: e.message, nextAttemptAt: new Date(now.getTime() + backoff) })
          .where(eq(deliveries.id, delivery.id)).run();
        result.retried++;
      } else {
        db().update(deliveries).set({ status: 'failed', attempts, error: e.message }).where(eq(deliveries.id, delivery.id)).run();
        result.failed++;
      }
    }
  }
  return result;
}

/** Marks sending campaigns with nothing left in the queue as sent. */
export function finishCampaigns(now = new Date()) {
  db().run(sql`UPDATE campaigns SET status = 'sent', finished_at = ${now.getTime()}, updated_at = ${now.getTime()}
    WHERE status = 'sending' AND NOT EXISTS (
      SELECT 1 FROM deliveries WHERE deliveries.campaign_id = campaigns.id AND deliveries.status = 'queued')`);
}

export function resumeCampaign(id: number) {
  db().update(campaigns).set({ status: 'sending', updatedAt: new Date() })
    .where(and(eq(campaigns.id, id), eq(campaigns.status, 'paused'))).run();
}
