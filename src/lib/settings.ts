import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { settings } from '../db/schema';

/** Sender details edited on the Settings screen. Real sends stay blocked until these are filled in. */
export const senderFields = {
  fromName: { label: 'From name', default: 'Augur' },
  fromAddress: { label: 'From address', default: 'news@augur.net' },
  replyTo: { label: 'Reply-to', default: '' },
  postalAddress: { label: 'Postal address', default: '' },
  privacyUrl: { label: 'Privacy policy link', default: 'https://www.augur.net/privacy/' },
  consentVersion: { label: 'Privacy policy revision', default: '' },
} as const;

export type SenderKey = keyof typeof senderFields;
export type Sender = Record<SenderKey, string>;

export function getSender(): Sender {
  const rows = db().select().from(settings).all();
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(
    Object.entries(senderFields).map(([key, field]) => [key, stored[key] ?? field.default]),
  ) as Sender;
}

export function saveSender(values: Partial<Sender>) {
  for (const [key, value] of Object.entries(values)) {
    if (!(key in senderFields) || value === undefined) continue;
    db().insert(settings).values({ key, value: value.trim() })
      .onConflictDoUpdate({ target: settings.key, set: { value: value.trim() } }).run();
  }
}

/** The fields still empty. Every one is required before a campaign can go to subscribers. */
export function missingSenderFields(sender = getSender()): SenderKey[] {
  return (Object.keys(senderFields) as SenderKey[]).filter((k) => !sender[k]);
}

export function getSetting(key: string): string | undefined {
  return db().select().from(settings).where(eq(settings.key, key)).get()?.value;
}
