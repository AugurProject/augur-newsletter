import { useState } from 'react';
import { draftMarkdown, type Scenario } from '../samples';
import { BackLink, Button, ConfirmDialog, StickyBar, useStuck, type Go } from '../ui';

export function Editor({ scenario, go }: { scenario: Scenario; go: Go }) {
  const sticky = useStuck();
  const [when, setWhen] = useState<'now' | 'later'>('now');
  const [testSent, setTestSent] = useState(false);
  const [open, setOpen] = useState(false);
  const ready = scenario === 'ready' || scenario === 'sending';
  const later = when === 'later';
  const problem = scenario === 'problem';
  const review = () => setOpen(true);
  return (
    <>
      <StickyBar shown={sticky.stuck} title="Q3 2026 progress report"><Button size="md" onClick={review}>Review and send</Button></StickyBar>
      <div className="screen">
        <header ref={sticky.ref} className="aug-page-header stack" style={{ gap: 16 }}>
          <BackLink label="Campaigns" onClick={() => go('campaigns')} />
          <div className="page-head">
            <div className="stack" style={{ gap: 8 }}>
              <h1 className="augur-type-heading-1">Q3 2026 progress report</h1>
              <p className="augur-type-metadata muted">Draft · Saved automatically</p>
              <div className="inline" style={{ marginTop: 8 }}><Button variant="outline" size="sm" onClick={() => setTestSent(true)}>Send test</Button></div>
            </div>
            <div className="page-actions"><Button size="lg" onClick={review}>Review and send</Button></div>
          </div>
          {testSent && <p className="augur-type-metadata" role="status">Test sent to your admin address. Check it in Gmail and Outlook before sending.</p>}
        </header>

        <div className="split">
          <form className="stack" style={{ gap: 24 }} aria-label="Campaign content" onSubmit={(e) => e.preventDefault()}>
            <div className="aug-form-field field">
              <label htmlFor="subject" className="augur-type-control">Subject line</label>
              <input id="subject" className="aug-input augur-type-ui" defaultValue="What shipped across Augur this quarter" />
            </div>
            <div className="aug-form-field field">
              <label htmlFor="preheader" className="augur-type-control">Preview text</label>
              <input id="preheader" className="aug-input augur-type-ui" aria-describedby="preheader-hint" defaultValue="" />
              <p id="preheader-hint" className="aug-form-field-description augur-type-metadata muted">Shown after the subject in most inboxes. Keep it under 90 characters.</p>
            </div>
            <div className="aug-form-field field">
              <label htmlFor="from" className="augur-type-control">From name</label>
              <input id="from" className="aug-input augur-type-ui" defaultValue="Augur" />
            </div>
            <div className="aug-form-field field">
              <div className="row" style={{ gap: 8 }}>
                <label htmlFor="body" className="augur-type-control">Content</label>
                <Button variant="link" onClick={() => go('email')}>Preview email</Button>
              </div>
              <textarea id="body" className="aug-input" aria-describedby="body-hint" defaultValue={draftMarkdown} />
              <p id="body-hint" className="aug-form-field-description augur-type-metadata muted">Markdown. Headings, links and lists carry over to the email.</p>
            </div>
          </form>

          <aside className="stack" style={{ gap: 16 }} aria-label="Delivery">
            <section className="panel">
              <h2 className="augur-type-control">Audience</h2>
              <div className="stack" style={{ gap: 4 }}>
                <span className="fig">1,190</span>
                <span className="augur-type-metadata muted">All confirmed subscribers. Unsubscribed, bounced and complained addresses are skipped.</span>
              </div>
            </section>
            <section className="panel">
              <h2 className="augur-type-control" id="when-label">When to send</h2>
              <div role="radiogroup" aria-labelledby="when-label">
                <label className="choice augur-type-ui"><input type="radio" name="when" checked={!later} onChange={() => setWhen('now')} />Send now</label>
                <label className="choice augur-type-ui"><input type="radio" name="when" checked={later} onChange={() => setWhen('later')} />Schedule for later</label>
              </div>
              {later && (
                <div className="field">
                  <label htmlFor="send-at" className="augur-type-metadata muted">Date and time (Asia/Manila)</label>
                  <input id="send-at" type="datetime-local" className="aug-input augur-type-ui" defaultValue="2026-12-03T09:00" />
                </div>
              )}
            </section>
            <section className="panel">
              <h2 className="augur-type-control">Added to every email</h2>
              <p className="augur-type-metadata muted">An unsubscribe link in the footer, one-click unsubscribe headers for Gmail and Yahoo, and the foundation's postal address.</p>
            </section>
          </aside>
        </div>
      </div>

      {ready ? (
        <ConfirmDialog open={open} onClose={() => setOpen(false)}
          title={later ? 'Schedule for 1,190 subscribers?' : 'Send to 1,190 subscribers now?'}
          description="Once it starts, a send can be paused but not taken back."
          actions={<>
            <Button variant="ghost" size="lg" onClick={() => setOpen(false)}>Keep editing</Button>
            <Button size="lg" onClick={() => { setOpen(false); go('campaigns'); }}>{later ? 'Schedule campaign' : 'Send campaign'}</Button>
          </>}>
          <dl className="summary">
            <dt>Subject</dt><dd>What shipped across Augur this quarter</dd>
            <dt>From</dt><dd>Augur</dd>
            <dt>Audience</dt><dd>1,190 confirmed subscribers</dd>
            <dt>When</dt><dd>{later ? '3 Dec 2026, 09:00 (Asia/Manila)' : 'Now, at the account’s sending rate'}</dd>
          </dl>
        </ConfirmDialog>
      ) : (
        <ConfirmDialog open={open} onClose={() => setOpen(false)}
          title={problem ? 'Sending is paused' : 'Sending isn’t ready yet'}
          description={problem
            ? 'AWS paused sending for this account. You can keep editing and send tests to yourself; campaigns go out again once AWS lifts the pause.'
            : 'AWS SES is still in sandbox and augur.net isn’t verified. Send a test to yourself now, and send to subscribers once setup is done.'}
          actions={<>
            <Button variant="ghost" size="lg" onClick={() => setOpen(false)}>Keep editing</Button>
            <Button size="lg" onClick={() => { setOpen(false); go(problem ? 'settings' : 'setup'); }}>{problem ? 'Open settings' : 'Start setup'}</Button>
          </>} />
      )}
    </>
  );
}
