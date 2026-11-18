import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

const now = sql`(unixepoch() * 1000)`;
const timestamp = (name: string) => integer(name, { mode: 'timestamp_ms' });

export const subscriberStatus = ['pending', 'confirmed', 'unsubscribed', 'bounced', 'complained'] as const;
export type SubscriberStatus = (typeof subscriberStatus)[number];

export const subscribers = sqliteTable('subscribers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull(),
  status: text('status', { enum: subscriberStatus }).notNull().default('pending'),
  source: text('source').notNull().default('augur.net form'),
  /** The privacy policy revision shown when the address was collected. */
  consentVersion: text('consent_version'),
  softBounces: integer('soft_bounces').notNull().default(0),
  createdAt: timestamp('created_at').notNull().default(now),
  confirmedAt: timestamp('confirmed_at'),
  unsubscribedAt: timestamp('unsubscribed_at'),
}, (t) => [uniqueIndex('subscribers_email').on(t.email), index('subscribers_status').on(t.status)]);

/** Addresses whose data was deleted, kept only as a SHA-256 hash so they are never mailed again. */
export const suppressions = sqliteTable('suppressions', {
  emailHash: text('email_hash').primaryKey(),
  reason: text('reason').notNull(),
  createdAt: timestamp('created_at').notNull().default(now),
});

export const campaignStatus = ['draft', 'scheduled', 'sending', 'paused', 'sent'] as const;
export type CampaignStatus = (typeof campaignStatus)[number];

export const campaigns = sqliteTable('campaigns', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  subject: text('subject').notNull().default(''),
  previewText: text('preview_text').notNull().default(''),
  bodyMarkdown: text('body_markdown').notNull().default(''),
  status: text('status', { enum: campaignStatus }).notNull().default('draft'),
  scheduledAt: timestamp('scheduled_at'),
  startedAt: timestamp('started_at'),
  finishedAt: timestamp('finished_at'),
  createdAt: timestamp('created_at').notNull().default(now),
  updatedAt: timestamp('updated_at').notNull().default(now),
});

export const deliveryStatus = ['queued', 'sent', 'failed'] as const;

/** One row per campaign and recipient: the send queue and its record. */
export const deliveries = sqliteTable('deliveries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  campaignId: integer('campaign_id').notNull().references(() => campaigns.id),
  subscriberId: integer('subscriber_id').notNull().references(() => subscribers.id, { onDelete: 'cascade' }),
  status: text('status', { enum: deliveryStatus }).notNull().default('queued'),
  attempts: integer('attempts').notNull().default(0),
  nextAttemptAt: timestamp('next_attempt_at').notNull().default(now),
  sesMessageId: text('ses_message_id'),
  error: text('error'),
  sentAt: timestamp('sent_at'),
}, (t) => [
  uniqueIndex('deliveries_campaign_subscriber').on(t.campaignId, t.subscriberId),
  index('deliveries_queue').on(t.status, t.nextAttemptAt),
  index('deliveries_message').on(t.sesMessageId),
]);

/** Bounce, complaint and delivery events from SES, as received through SNS. */
export const events = sqliteTable('events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  type: text('type').notNull(),
  email: text('email'),
  sesMessageId: text('ses_message_id'),
  campaignId: integer('campaign_id'),
  detail: text('detail', { mode: 'json' }),
  receivedAt: timestamp('received_at').notNull().default(now),
}, (t) => [index('events_campaign').on(t.campaignId)]);

export const admins = sqliteTable('admins', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at').notNull().default(now),
});

export const sessions = sqliteTable('sessions', {
  /** SHA-256 of the cookie value; the raw token is never stored. */
  id: text('id').primaryKey(),
  adminId: integer('admin_id').notNull().references(() => admins.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at').notNull(),
});

/** Sender details and other values edited on the Settings screen. */
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});
