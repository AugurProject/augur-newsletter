/** The augur.net newsletter pages and the footer sign-up, as designed on the canvas.
 * They will be built in the website repo; these copies show the flow end to end. */
import { useState, type FormEvent, type ReactNode } from 'react';
import { sampleEmail } from '../samples';
import { Icon } from '../ui';

const strong = { color: 'var(--foreground)' } as const;
const xl = 'aug-button aug-button--xl augur-type-control';

function Page({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="pub-head"><a href="#" aria-label="augur.net home"><img src="/brand/horizontal-reversed.svg" alt="Augur" /></a></header>
      <main className="pub">
        <span className="augur-type-control" style={{ color: 'var(--primary)' }}>Newsletter</span>
        {children}
      </main>
    </>
  );
}

const Back = ({ label = 'Back to augur.net' }: { label?: string }) => (
  <div className="inline" style={{ marginTop: 8 }}><a href="#" className={`${xl} aug-button--outline`} style={{ textDecoration: 'none' }}>{label}</a></div>
);

export const Confirmed = () => (
  <Page>
    <h1 className="ed-title">You're subscribed</h1>
    <p className="ed-lead muted">Updates from Augur will go to <span style={strong}>{sampleEmail}</span>: progress reports and news about Augur.</p>
    <p className="ed-meta muted">Every email has an unsubscribe link at the bottom. One click is enough.</p>
    <Back />
  </Page>
);

export const ConfirmUsed = () => (
  <Page>
    <h1 className="ed-title">You've already confirmed</h1>
    <p className="ed-lead muted">This link has been used before, so there's nothing more to do. Augur updates will keep coming to your inbox.</p>
    <p className="ed-meta muted">If you unsubscribed since then, this link won't sign you up again. Use the sign-up form at the bottom of any augur.net page instead.</p>
    <Back />
  </Page>
);

export function ConfirmExpired() {
  const [sent, setSent] = useState(false);
  const send = (e: FormEvent) => { e.preventDefault(); setSent(true); };
  return (
    <Page>
      {sent ? (
        <>
          <h1 className="ed-title" role="status">Check your inbox</h1>
          <p className="ed-lead muted">We sent a new confirmation link. Open it within 7 days to start getting updates.</p>
          <Back />
        </>
      ) : (
        <>
          <h1 className="ed-title">This link has expired</h1>
          <p className="ed-lead muted">Confirmation links work for 7 days, so you weren't added. Enter your address and we'll send a fresh one.</p>
          <form className="stack" style={{ gap: 12, marginTop: 8 }} onSubmit={send}>
            <div className="aug-form-field field">
              <label htmlFor="resend-email" className="augur-type-control">Email address</label>
              <div style={{ display: 'flex' }}>
                <input id="resend-email" type="email" autoComplete="email" placeholder="you@example.com" className="aug-input augur-type-ui" style={{ flex: 1, minWidth: 0 }} />
                <button type="submit" className="aug-button aug-button--default aug-button--lg augur-type-control">Send a new link</button>
              </div>
            </div>
          </form>
        </>
      )}
    </Page>
  );
}

export const ConfirmInvalid = () => (
  <Page>
    <h1 className="ed-title">We couldn't read this link</h1>
    <p className="ed-lead muted">Part of it may have been cut off when it was copied. Open the link straight from the confirmation email, or copy all of it, including the end.</p>
    <p className="ed-meta muted">Still not working? Sign up again from the form at the bottom of any augur.net page and we'll send a new link.</p>
    <Back label="Go to the sign-up form" />
  </Page>
);

export function Unsubscribe() {
  const [done, setDone] = useState(false);
  return (
    <Page>
      {done ? (
        <>
          <h1 className="ed-title" role="status">You're unsubscribed</h1>
          <p className="ed-lead muted">No more newsletter emails will go to <span style={strong}>{sampleEmail}</span>. If one was already on its way, it may still arrive.</p>
          <div className="inline" style={{ marginTop: 8 }}><button type="button" className={`${xl} aug-button--outline`} onClick={() => setDone(false)}>Subscribe again</button></div>
        </>
      ) : (
        <>
          <h1 className="ed-title">Stop getting Augur updates?</h1>
          <p className="ed-lead muted">We'll stop emailing <span style={strong}>{sampleEmail}</span>. Nothing else about your address is kept beyond a record that you opted out.</p>
          <div className="inline actions-stretch" style={{ marginTop: 8 }}>
            <button type="button" className={`${xl} aug-button--default`} onClick={() => setDone(true)}>Unsubscribe</button>
            <a href="#" className={`${xl} aug-button--ghost`} style={{ textDecoration: 'none' }}>Keep getting updates</a>
          </div>
        </>
      )}
    </Page>
  );
}

export function UnsubscribeAlready() {
  const [sent, setSent] = useState(false);
  return (
    <Page>
      {sent ? (
        <>
          <h1 className="ed-title" role="status">Check your inbox</h1>
          <p className="ed-lead muted">We sent a confirmation link to <span style={strong}>{sampleEmail}</span>. You're back on the list once you open it.</p>
          <Back />
        </>
      ) : (
        <>
          <h1 className="ed-title">You're already unsubscribed</h1>
          <p className="ed-lead muted"><span style={strong}>{sampleEmail}</span> isn't on the list, so no more newsletter emails will go to it.</p>
          <div className="inline actions-stretch" style={{ marginTop: 8 }}>
            <a href="#" className={`${xl} aug-button--outline`} style={{ textDecoration: 'none' }}>Back to augur.net</a>
            <button type="button" className={`${xl} aug-button--ghost`} onClick={() => setSent(true)}>Subscribe again</button>
          </div>
        </>
      )}
    </Page>
  );
}

export const UnsubscribeInvalid = () => (
  <Page>
    <h1 className="ed-title">We couldn't read this unsubscribe link</h1>
    <p className="ed-lead muted">Part of it may have been cut off when it was copied. Nothing has changed yet, so you're still subscribed.</p>
    <div className="stack" style={{ gap: 12 }}>
      <p className="augur-type-control" style={{ margin: 0 }}>Other ways to stop the emails</p>
      <ul className="augur-type-body muted" style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <li>Open the Unsubscribe link at the bottom of any recent Augur email, without copying it.</li>
        <li>Use your mail app's own Unsubscribe button, shown next to the sender.</li>
        <li>Write to us at <a href="#" style={strong}>[contact address]</a> and we'll remove you by hand.</li>
      </ul>
    </div>
    <Back />
  </Page>
);

type FormState = 'idle' | 'sending' | 'error' | 'sent';

export function FooterSignup() {
  const [state, setState] = useState<FormState>('idle');
  const [email, setEmail] = useState('');
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get('email') ?? '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { setState('error'); return; }
    setEmail(value);
    setState('sending');
    setTimeout(() => setState('sent'), 900);
  };
  return (
    <div style={{ minHeight: '100%', background: 'var(--background)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, minHeight: 160, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="augur-type-metadata muted">Page content above the footer</span>
      </div>
      <footer style={{ background: 'var(--card)', padding: '64px 48px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 64, alignItems: 'start' }}>
        <div className="stack" style={{ gap: 40 }}>
          <div className="stack" style={{ gap: 16 }}>
            <img src="/brand/horizontal-reversed.svg" alt="Augur" style={{ width: 150, height: 'auto', display: 'block' }} />
            <p className="augur-type-ui muted" style={{ margin: 0, maxWidth: 300 }}>Augur's work is funded and coordinated by the Lituus Foundation.</p>
          </div>
          <section className="stack" aria-labelledby="nl-title" style={{ width: '100%', maxWidth: 440, gap: 0 }}>
            <h2 id="nl-title" className="augur-type-heading-2" style={{ margin: '0 0 8px' }}>Follow Augur's progress</h2>
            {state === 'sent' ? (
              <div role="status" className="stack" style={{ gap: 12, padding: 20, background: 'var(--muted)', borderTop: '2px solid var(--primary)' }}>
                <p className="augur-type-control" style={{ margin: 0, display: 'flex', gap: 10, alignItems: 'center' }}>{Icon.mail()}Check your inbox</p>
                <p className="augur-type-body" style={{ margin: 0 }}>We sent a confirmation link to <strong>{email}</strong>. Open it within 7 days to start getting updates. Nothing else is sent until you confirm.</p>
                <p className="augur-type-metadata muted" style={{ margin: 0 }}>Not there in a few minutes? Check spam or promotions.</p>
                <div className="inline"><button type="button" className="aug-button aug-button--ghost aug-button--lg augur-type-control" onClick={() => setState('idle')}>Use a different address</button></div>
              </div>
            ) : (
              <>
                <p className="augur-type-body muted" style={{ margin: '0 0 20px' }}>Research, development and product updates, by email.</p>
                <form className="stack" style={{ gap: 12 }} onSubmit={submit} aria-busy={state === 'sending'} noValidate>
                  <div className="aug-form-field field">
                    <label htmlFor="nl-email" className="augur-type-control">Email address</label>
                    <div style={{ display: 'flex' }}>
                      <input id="nl-email" name="email" type="email" autoComplete="email" defaultValue={email} aria-invalid={state === 'error'} aria-describedby="nl-error" className="aug-input augur-type-ui" style={{ flex: 1, minWidth: 0 }} />
                      <button type="submit" className="aug-button aug-button--default aug-button--lg augur-type-control">{state === 'sending' ? 'Sending…' : 'Subscribe'}</button>
                    </div>
                  </div>
                  {state === 'error' && <p id="nl-error" className="augur-type-ui" role="alert" style={{ margin: 0, display: 'flex', gap: 8, alignItems: 'flex-start' }}>{Icon.alert()}Enter a valid email address, like you@example.com.</p>}
                </form>
              </>
            )}
          </section>
        </div>
        <div className="stack" style={{ gap: 16 }}>
          <span className="augur-type-control muted">Same result without JavaScript: /newsletter/subscribed/</span>
          <div style={{ border: '1px solid var(--border-quiet)', background: 'var(--background)', padding: '40px 32px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <img src="/brand/horizontal-reversed.svg" alt="Augur" style={{ width: 120, height: 'auto', display: 'block', marginBottom: 32 }} />
            <h3 className="augur-type-heading-1" style={{ margin: 0 }}>Check your inbox</h3>
            <p className="augur-type-body muted" style={{ margin: 0 }}>We sent a confirmation link to the address you entered. Open it within 7 days to start getting updates. Nothing else is sent until you confirm.</p>
            <div className="inline" style={{ marginTop: 8 }}><a href="#" className="aug-button aug-button--outline aug-button--lg augur-type-control" style={{ textDecoration: 'none' }}>Back to the homepage</a></div>
          </div>
        </div>
      </footer>
    </div>
  );
}
