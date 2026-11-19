import { useEffect, useRef, useState, type ReactNode } from 'react';
import { dnsRecords, type Scenario } from '../samples';
import { BackLink, Button, Icon, type Go } from '../ui';

const names = ['SES production access', 'augur.net DNS records', 'Bounce and complaint events'];
const pending = ['Waiting for AWS to grant production access', 'Records not found yet', 'No subscription confirmation yet'];
const ok = ['Production access granted', 'All records found', 'Subscription confirmed'];

function StepBody({ index }: { index: number }) {
  if (index === 0) return (
    <section className="panel" aria-labelledby="s1">
      <div className="stack" style={{ gap: 8 }}>
        <h2 id="s1" className="augur-type-heading-2">Get production access in AWS SES</h2>
        <p className="augur-type-body muted">New SES accounts start in a sandbox and can only send to verified addresses. Request production access from the SES console and describe how people opt in.</p>
      </div>
      <ol className="augur-type-body" style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <li>Open the SES console in the region you'll send from.</li>
        <li>Choose "Request production access" and pick Marketing as the mail type.</li>
        <li>Say that people sign up on augur.net, confirm by email, and every email has an unsubscribe link and one-click unsubscribe.</li>
      </ol>
      <div className="inline">
        <Button asChild variant="outline" size="md"><a href="https://console.aws.amazon.com/ses/" target="_blank" rel="noopener" style={{ textDecoration: 'none' }}>Open the SES console ↗</a></Button>
      </div>
    </section>
  );
  if (index === 1) return (
    <section className="panel" aria-labelledby="s2">
      <div className="stack" style={{ gap: 8 }}>
        <h2 id="s2" className="augur-type-heading-2">Add the augur.net DNS records</h2>
        <p className="augur-type-body muted">Add these where augur.net's DNS is managed. SES usually sees them within an hour. Bracketed values come from SES once the domain identity exists.</p>
      </div>
      <div className="table-wrap">
        <table className="rtable">
          <thead><tr><th scope="col">Record</th><th scope="col">Type</th><th scope="col">Name</th><th scope="col">Value</th></tr></thead>
          <tbody>
            {dnsRecords.map((r) => (
              <tr key={r.label}>
                <td><span className="augur-type-control">{r.label}</span></td>
                <td data-label="Type" className="code">{r.type}</td>
                <td data-label="Name" className="code">{r.name}</td>
                <td data-label="Value" className="code">{r.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
  return (
    <section className="panel" aria-labelledby="s3">
      <div className="stack" style={{ gap: 8 }}>
        <h2 id="s3" className="augur-type-heading-2">Connect bounce and complaint events</h2>
        <p className="augur-type-body muted">Create an SNS topic for the newsletter's configuration set and subscribe this address to it over HTTPS. The manager confirms the subscription on its own.</p>
      </div>
      <div className="field" style={{ maxWidth: 640 }}>
        <label htmlFor="hook" className="augur-type-metadata muted">Webhook address</label>
        <input id="hook" className="aug-input code" readOnly defaultValue="https://newsletter.augur.net/hooks/ses" />
      </div>
    </section>
  );
}

export function Setup({ scenario, go }: { scenario: Scenario; go: Go }) {
  const start = scenario !== 'setup';
  const [passed, setPassed] = useState([start, start, start]);
  const [step, setStep] = useState(0);
  const [checking, setChecking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const allDone = passed.every(Boolean);
  const inStep = step < 3;
  const check = () => {
    if (checking || !inStep) return;
    setChecking(true);
    timer.current = setTimeout(() => {
      setPassed((p) => p.map((v, i) => (i === step ? true : v)));
      setChecking(false);
    }, 1000);
  };
  // One green button per view: "Check now" until the step passes, then the way forward.
  const stepPassed = inStep && passed[step];
  const status: ReactNode = inStep && (
    <div className="row" role="status">
      <span className="augur-type-control ok-line">{stepPassed && Icon.check()}Status: {stepPassed ? ok[step] : pending[step]}</span>
      <Button variant={stepPassed ? 'outline' : 'default'} size="md" loading={checking} onClick={check}>{stepPassed ? 'Check again' : 'Check now'}</Button>
    </div>
  );
  const nextLabel = step < 2 ? (passed[step] ? 'Next step' : 'Skip for now') : step === 2 ? (allDone ? 'Finish' : 'Finish later') : 'Go to campaigns';
  const nextVariant = step === 3 ? 'default' : step < 2 ? (passed[step] ? 'default' : 'secondary') : allDone ? 'default' : 'secondary';
  return (
    <div className="screen" style={{ maxWidth: 920 }}>
      <header className="aug-page-header stack" style={{ gap: 16 }}>
        <BackLink label="Settings" onClick={() => go('settings')} />
        <div className="stack" style={{ gap: 8 }}>
          <h1 className="augur-type-heading-1">Set up sending</h1>
          <p className="augur-type-body muted">Three steps before campaigns can go out. You can skip a step that is still waiting on AWS or DNS and come back to it; Finish appears once all three pass.</p>
        </div>
      </header>

      <ol className="stepper" aria-label="Setup steps">
        {names.map((name, i) => {
          const current = i === step;
          return (
            <li key={name} className="step" data-state={current ? 'current' : passed[i] ? 'done' : 'todo'} aria-current={current ? 'step' : undefined}>
              <button type="button" className="step-btn" onClick={() => setStep(i)}>
                <span className="step-badge" data-state={passed[i] ? 'done' : current ? 'current' : 'todo'} aria-hidden="true">{passed[i] ? Icon.check(22) : i + 1}</span>
                <span className="stack" style={{ gap: 2, minWidth: 0 }}>
                  <span className="augur-type-metadata step-meta">Step {i + 1} · {passed[i] ? 'Done' : 'To do'}</span>
                  <span className="augur-type-control step-name">{name}</span>
                </span>
              </button>
              {current && <div className="step-body"><StepBody index={i} />{status}</div>}
            </li>
          );
        })}
      </ol>

      {step === 3 && (
        <section className="panel" aria-labelledby="done" role="status">
          <h2 id="done" className="augur-type-heading-2 ok-line">{allDone && Icon.check(22)}{allDone ? 'Sending is ready' : 'Setup isn’t finished yet'}</h2>
          <p className="augur-type-body muted">{allDone ? 'All three steps pass. Campaigns can go to every confirmed subscriber.' : 'Some steps still need work. Settings shows which, and the notice at the top of the app stays until they pass. Drafts and test sends work in the meantime.'}</p>
        </section>
      )}

      <div className="wizard-nav">
        <Button variant="ghost" size="lg" onClick={() => (step === 0 ? go('campaigns') : setStep(step - 1))}>{step === 0 ? 'Exit setup' : 'Back'}</Button>
        <Button variant={nextVariant} size="lg" onClick={() => (step < 3 ? setStep(step + 1) : go(allDone ? 'setup-complete' : 'campaigns'))}>{nextLabel}</Button>
      </div>
    </div>
  );
}
