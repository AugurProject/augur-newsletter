/** Sample data for the prototype at /prototype, taken from the design canvas. Nothing here is real. */

export type Scenario = 'setup' | 'ready' | 'sending' | 'problem';
export const scenarios: { id: Scenario; label: string }[] = [
  { id: 'setup', label: 'First run, setup not done' },
  { id: 'ready', label: 'Ready' },
  { id: 'sending', label: 'Sending in progress' },
  { id: 'problem', label: 'Sending paused by AWS' },
];

export type Route =
  | 'signin' | 'campaigns' | 'editor' | 'report' | 'email' | 'subscribers' | 'settings' | 'setup'
  | 'confirm-email' | 'footer-signup' | 'confirmed' | 'confirm-used' | 'confirm-expired' | 'confirm-invalid'
  | 'unsubscribe' | 'unsubscribe-already' | 'unsubscribe-invalid';

/** Screens grouped as in the canvas; the address shown is where each one will live. */
export const routes: { group: string; items: { id: Route; label: string; address: string }[] }[] = [
  { group: 'Manager', items: [
    { id: 'signin', label: 'Sign in', address: 'newsletter.augur.net/sign-in' },
    { id: 'campaigns', label: 'Campaigns', address: 'newsletter.augur.net/campaigns' },
    { id: 'editor', label: 'Campaign editor', address: 'newsletter.augur.net/campaigns/q3-2026/edit' },
    { id: 'report', label: 'Campaign report', address: 'newsletter.augur.net/campaigns/report' },
    { id: 'email', label: 'Email preview', address: 'newsletter.augur.net/campaigns/q3-2026/preview' },
    { id: 'subscribers', label: 'Subscribers', address: 'newsletter.augur.net/subscribers' },
    { id: 'settings', label: 'Settings', address: 'newsletter.augur.net/settings' },
    { id: 'setup', label: 'Setup wizard', address: 'newsletter.augur.net/settings/setup' },
  ] },
  { group: 'Emails', items: [
    { id: 'confirm-email', label: 'Confirmation email', address: 'Inbox: confirm your subscription' },
  ] },
  { group: 'augur.net', items: [
    { id: 'footer-signup', label: 'Footer sign-up', address: 'augur.net (footer)' },
    { id: 'confirmed', label: 'Subscription confirmed', address: 'augur.net/newsletter/confirmed/' },
    { id: 'confirm-used', label: 'Link already used', address: 'augur.net/newsletter/confirm-used/' },
    { id: 'confirm-expired', label: 'Link expired', address: 'augur.net/newsletter/confirm-expired/' },
    { id: 'confirm-invalid', label: 'Link invalid', address: 'augur.net/newsletter/confirm-invalid/' },
    { id: 'unsubscribe', label: 'Unsubscribe', address: 'augur.net/newsletter/unsubscribe/' },
    { id: 'unsubscribe-already', label: 'Already unsubscribed', address: 'augur.net/newsletter/already-unsubscribed/' },
    { id: 'unsubscribe-invalid', label: 'Unsubscribe link invalid', address: 'augur.net/newsletter/unsubscribe-invalid/' },
  ] },
];

export const managerRoutes: Route[] = ['campaigns', 'editor', 'report', 'email', 'subscribers', 'settings', 'setup'];
export const allRoutes = routes.flatMap((g) => g.items);

export const sampleEmail = 'm.santos@example.com';

export const draftMarkdown = '## What shipped\n\n[Summary of the quarter in two or three sentences]\n\n- [Item and link]\n- [Item and link]\n\n## What is next\n\n[What the team is working on, written as "designed to" for anything not live]\n\n[Read the full report](https://www.augur.net/blog/)';

export type CampaignRow = {
  name: string; subject: string; audience: string; kind: 'draft' | 'scheduled' | 'sent';
  status: string; date: string; dateLabel: string; action: string; to: Route; pct?: string; progress?: string;
};

export function campaignRows(scenario: Scenario): CampaignRow[] {
  if (scenario === 'setup') return [];
  const devcon: CampaignRow = { name: 'DevCon recap', subject: 'The new augur.net, and what we showed at DevCon', audience: 'All confirmed subscribers', kind: 'scheduled', status: 'Scheduled', date: '3 Dec 2026, 09:00', dateLabel: 'Sends at', action: 'Edit', to: 'editor' };
  if (scenario === 'sending') Object.assign(devcon, { status: 'Sending', date: 'Started 30 Nov 2026, 09:00', dateLabel: 'Progress', action: 'View', to: 'report', pct: '51%', progress: '612 of 1,190 sent' });
  if (scenario === 'problem') Object.assign(devcon, { status: 'Paused', date: 'Started 30 Nov 2026, 09:00', dateLabel: 'Progress', action: 'View', to: 'report', pct: '36%', progress: 'Stopped at 431 of 1,190' });
  return [
    { name: 'Q3 2026 progress report', subject: 'What shipped across Augur this quarter', audience: 'All confirmed subscribers', kind: 'draft', status: 'Draft', date: '28 Nov 2026', dateLabel: 'Last edited', action: 'Edit', to: 'editor' },
    devcon,
    { name: 'Q2 2026 progress report', subject: 'Augur Q2 2026: progress report', audience: 'All confirmed subscribers', kind: 'sent', status: 'Sent', date: '1 Oct 2026', dateLabel: 'Sent', action: 'View report', to: 'report' },
  ];
}

type Stat = { label: string; value: string; note: string };
type ReportEvent = { email: string; kind: string; reason: string; status: string };
export type ReportView = {
  status: string; title: string; meta: string; inFlight: boolean; pct: string; progressText: string; progressNote: string;
  stats: Stat[]; health: string; events: ReportEvent[];
};

export function report(scenario: Scenario): ReportView {
  const stat = (label: string, value: string, note: string) => ({ label, value, note });
  const hard = { kind: 'Hard bounce', reason: 'Mailbox does not exist', status: 'Suppressed' };
  const soft = { kind: 'Soft bounce', reason: 'Mailbox full, retried 3 times', status: 'Suppressed' };
  const complaint = { kind: 'Complaint', reason: 'Marked as spam', status: 'Suppressed' };
  if (scenario === 'sending') return {
    status: 'Sending', title: 'DevCon recap', meta: 'Started 30 Nov 2026, 09:00 · All confirmed subscribers', inFlight: true, pct: '51%',
    progressText: '612 of 1,190 sent', progressNote: 'Sending at the account’s rate. Results update as SES reports them.',
    stats: [stat('Delivered', '604', '98.7% of sent'), stat('Bounced', '3', '0.5% of sent'), stat('Complaints', '0', '0% of sent'), stat('Unsubscribed', '1', 'So far')],
    health: 'Bounce rate 0.5% and complaint rate 0% so far. AWS reviews accounts above a 5% bounce rate or a 0.1% complaint rate.',
    events: [{ email: 'p.reyes@example.com', ...hard }, { email: 'dev@example.org', ...hard }, { email: 'k.tan@example.net', ...soft }],
  };
  if (scenario === 'problem') return {
    status: 'Paused', title: 'DevCon recap', meta: 'Started 30 Nov 2026, 09:00 · All confirmed subscribers', inFlight: true, pct: '36%',
    progressText: 'Stopped at 431 of 1,190', progressNote: 'AWS paused sending for the account. The rest stay queued.',
    stats: [stat('Delivered', '418', '97.0% of sent'), stat('Bounced', '10', '2.3% of sent'), stat('Complaints', '3', '0.7% of sent'), stat('Unsubscribed', '6', 'So far')],
    health: 'Complaint rate 0.7%, above the 0.1% at which AWS reviews an account. Check where these addresses came from before asking AWS to lift the pause.',
    events: [{ email: 'a.lim@example.com', ...complaint }, { email: 'j.cruz@example.org', ...complaint }, { email: 'm.ong@example.net', ...complaint }, { email: 'old-list@example.com', ...hard }],
  };
  return {
    status: 'Sent', title: 'Q2 2026 progress report', meta: 'Sent 1 Oct 2026 · 1,098 confirmed subscribers', inFlight: false, pct: '100%', progressText: '', progressNote: '',
    stats: [stat('Delivered', '1,089', '99.2% of sent'), stat('Bounced', '9', '0.8% of sent'), stat('Complaints', '0', '0% of sent'), stat('Unsubscribed', '4', '0.4% of delivered')],
    health: 'Bounce rate 0.8% and complaint rate 0%. AWS reviews accounts above a 5% bounce rate or a 0.1% complaint rate.',
    events: [{ email: 'p.reyes@example.com', ...hard }, { email: 'dev@example.org', ...hard }, { email: 'k.tan@example.net', ...soft }],
  };
}

export type SubscriberKey = 'confirmed' | 'pending' | 'unsubscribed' | 'bounced' | 'complained';
export const subscriberCounts: Record<SubscriberKey, string> = { confirmed: '1,190', pending: '31', unsubscribed: '19', bounced: '6', complained: '2' };

export function people(scenario: Scenario) {
  if (scenario === 'setup') return [];
  return [
    { email: 'm.santos@example.com', status: 'Confirmed', key: 'confirmed', source: 'augur.net form', date: '24 Nov 2026' },
    { email: 'r.villanueva@example.org', status: 'Confirmed', key: 'confirmed', source: 'augur.net form', date: '21 Nov 2026' },
    { email: 'oracle-dev@example.net', status: 'Confirmed', key: 'confirmed', source: 'augur.net form', date: '12 Aug 2026' },
    { email: 'h.nakamura@example.com', status: 'Confirmed', key: 'confirmed', source: 'augur.net form', date: '3 Jul 2026' },
    { email: 'new.reader@example.com', status: 'Pending', key: 'pending', source: 'augur.net form', date: '30 Nov 2026' },
    { email: 'l.garcia@example.org', status: 'Unsubscribed', key: 'unsubscribed', source: 'augur.net form', date: '9 Sep 2026' },
    { email: 'p.reyes@example.com', status: 'Bounced', key: 'bounced', source: 'augur.net form', date: '18 Jun 2026' },
    { email: 'a.lim@example.com', status: 'Complained', key: 'complained', source: 'augur.net form', date: '2 May 2026' },
  ] satisfies { email: string; status: string; key: SubscriberKey; source: string; date: string }[];
}

export function checks(scenario: Scenario) {
  const setup = scenario === 'setup';
  const problem = scenario === 'problem';
  const pass = 'Passing';
  const need = 'Needs setup';
  return [
    { name: 'SES account', group: 'AWS', status: setup ? 'Sandbox' : problem ? 'Paused' : pass,
      detail: setup ? 'Can only send to verified addresses until AWS grants production access.' : problem ? 'AWS paused sending after the complaint rate passed the level it allows.' : 'Production access. Rate and daily quota are in the SES console.',
      bad: setup || problem },
    { name: 'Sender details', group: 'This manager', status: setup ? need : pass, detail: setup ? 'Reply-to and postal address are empty.' : 'All filled in.', bad: setup },
    { name: 'Domain identity', group: 'augur.net DNS', status: setup ? need : pass, detail: setup ? 'augur.net isn’t verified in SES yet.' : 'augur.net is verified in SES.', bad: setup },
    { name: 'DKIM records', group: 'augur.net DNS', status: setup ? need : pass, detail: setup ? '0 of 3 CNAME records found.' : '3 of 3 CNAME records found.', bad: setup },
    { name: 'MAIL FROM and SPF', group: 'augur.net DNS', status: setup ? need : pass, detail: setup ? 'No MX or SPF record on mail.augur.net.' : 'mail.augur.net MX and SPF found.', bad: setup },
    { name: 'DMARC', group: 'augur.net DNS', status: setup ? need : pass, detail: setup ? 'No record on _dmarc.augur.net.' : 'p=none, reports on.', bad: setup },
    { name: 'Bounce and complaint events', group: 'AWS SNS', status: setup ? need : pass, detail: setup ? 'Webhook isn’t subscribed to the SNS topic.' : 'Last event received 30 Nov 2026, 09:14.', bad: setup },
  ];
}

export const dnsRecords = [
  { label: 'DKIM', type: 'CNAME ×3', name: '[token]._domainkey.augur.net', value: '[token].dkim.amazonses.com' },
  { label: 'MAIL FROM', type: 'MX', name: 'mail.augur.net', value: '10 feedback-smtp.[region].amazonses.com' },
  { label: 'SPF', type: 'TXT', name: 'mail.augur.net', value: '"v=spf1 include:amazonses.com ~all"' },
  { label: 'DMARC', type: 'TXT', name: '_dmarc.augur.net', value: '"v=DMARC1; p=none; rua=mailto:[report address]"' },
];
