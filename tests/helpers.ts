import { getMailer, LogMailer } from '../src/lib/mailer';
import { saveSender } from '../src/lib/settings';

export const outbox = () => (getMailer() as LogMailer).sent;

export const fillSender = () => saveSender({
  fromName: 'Augur', fromAddress: 'news@example.test', replyTo: 'hello@example.test',
  postalAddress: '1 Example Street', privacyUrl: 'https://www.example.test/privacy/', consentVersion: '2026-11-30',
});

/** Pulls the confirm or unsubscribe token out of a sent message. */
export const linkToken = (html: string, kind: 'c' | 'u') => {
  const m = html.match(new RegExp(`/${kind}/([A-Za-z0-9._-]+)`));
  if (!m) throw new Error(`no /${kind}/ link`);
  return m[1]!;
};
