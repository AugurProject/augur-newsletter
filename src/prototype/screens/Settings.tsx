import { useEffect, useRef, useState } from 'react';
import { checks, type Scenario } from '../samples';
import { Button, Icon, type Go } from '../ui';

export function Settings({ scenario, go }: { scenario: Scenario; go: Go }) {
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const list = checks(scenario);
  const failing = list.filter((c) => c.bad).length;
  const refresh = () => {
    if (checking) return;
    setChecking(true);
    timer.current = setTimeout(() => { setChecking(false); setChecked(true); }, 1200);
  };
  const toWizard = () => go('setup');
  return (
    <div className="screen">
      <header className="aug-page-header">
        <div className="page-head">
          <div className="stack" style={{ gap: 8, maxWidth: 640 }}>
            <h1 className="augur-type-heading-1">Settings</h1>
            <p className="augur-type-body muted">What the manager needs from AWS and augur.net's DNS to send. Checks run every hour and when you refresh them.</p>
          </div>
          <div className="page-actions">{scenario === 'setup' && <Button size="lg" onClick={toWizard}>Run setup</Button>}</div>
        </div>
      </header>

      <section className="stack" style={{ gap: 16 }} aria-labelledby="checks-title">
        <div className="row">
          <div className="stack" style={{ gap: 4 }}>
            <h2 id="checks-title" className="augur-type-heading-2">Sending checks</h2>
            <p className="augur-type-metadata muted" role="status">{failing === 0 ? `All ${list.length} checks passing` : `${failing} of ${list.length} need attention`} · Last checked {checked ? 'just now' : '30 Nov 2026, 09:00'}</p>
          </div>
          <Button variant="outline" size="md" loading={checking} onClick={refresh}>Refresh checks</Button>
        </div>
        <div className="table-wrap">
          <table className="rtable">
            <thead><tr><th scope="col">Check</th><th scope="col">Status</th><th scope="col">Details</th><th scope="col" className="end"><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.name}>
                  <td><div className="stack" style={{ gap: 2 }}><span className="augur-type-control">{c.name}</span><span className="augur-type-metadata muted">{c.group}</span></div></td>
                  <td data-label="Status"><span className="augur-type-control ok-line">{!c.bad && Icon.check()}{c.status}</span></td>
                  <td data-label="Details" className="muted">{c.detail}</td>
                  <td className="end">{c.bad && <Button variant="outline" size="sm" className="row-action" onClick={toWizard}>Fix in wizard</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" aria-labelledby="sender-title">
        <div className="row">
          <h2 id="sender-title" className="augur-type-heading-2">Sender details</h2>
          <Button variant="outline" size="sm">Edit</Button>
        </div>
        <dl className="summary">
          <dt>From name</dt><dd>Augur</dd>
          <dt>From address</dt><dd className="code">news@augur.net</dd>
          <dt>Reply-to</dt><dd className="code">{scenario === 'setup' ? 'Not set' : '[reply-to address]'}</dd>
          <dt>Postal address</dt><dd>{scenario === 'setup' ? 'Not set' : 'Lituus Foundation · [postal address]'}</dd>
          <dt>Privacy policy</dt><dd className="code">[Privacy policy link]</dd>
          <dt>Manager address</dt><dd className="code">https://newsletter.augur.net</dd>
        </dl>
        <p className="augur-type-metadata muted">The postal address appears in every email footer. Bulk-mail rules in the US and EU expect one. Campaigns can't go to subscribers until every detail is filled in; test sends work meanwhile.</p>
      </section>

      <section className="stack" style={{ gap: 12 }} aria-labelledby="wizard-title">
        <h2 id="wizard-title" className="augur-type-heading-2">Setup wizard</h2>
        <p className="augur-type-body muted" style={{ maxWidth: 640 }}>Walks through the SES account, the DNS records and the event webhook one step at a time. Safe to run again: steps that already pass are marked done.</p>
        <div className="inline"><Button variant="outline" size="md" onClick={toWizard}>Open setup wizard</Button></div>
      </section>
    </div>
  );
}
