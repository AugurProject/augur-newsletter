import type { CSSProperties, ReactNode } from 'react';
import { sampleEmail } from '../samples';
import type { Go } from '../ui';

/** Inbox-style previews of the two emails. The real ones are built by src/emails (React Email). */
const ink = '#0e0e21';
const muted = '#4a4b61';
const body: CSSProperties = { margin: 0, font: '400 16px/26px var(--augur-font-secondary)' };
const small: CSSProperties = { margin: 0, font: '400 14px/22px var(--augur-font-secondary)', color: muted };
const h1: CSSProperties = { margin: 0, font: '600 28px/34px var(--augur-font-primary)', letterSpacing: '-0.005em' };
const h2: CSSProperties = { margin: '8px 0 0', font: '600 20px/26px var(--augur-font-primary)' };
const cta: CSSProperties = { display: 'inline-block', padding: '14px 24px', background: '#095e42', color: '#ffffff', textDecoration: 'none', font: '600 16px/20px var(--augur-font-primary)' };

function Frame({ subject, preview, label, note, back, footer, children }: {
  subject: string; preview: string; label: string; note: string; back?: () => void; footer: ReactNode; children: ReactNode;
}) {
  return (
    <div style={{ minHeight: '100%', background: 'var(--muted)' }}>
      <div className="screen" style={{ alignItems: 'center' }}>
        <div className="stack" style={{ width: '100%', maxWidth: 600, gap: 4 }}>
          {back && <button type="button" className="back" onClick={back} style={{ marginBottom: 12 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>Back to the editor</button>}
          <span className="augur-type-metadata muted">From: Augur &lt;news@augur.net&gt;</span>
          <span className="augur-type-control">{subject}</span>
          <span className="augur-type-metadata muted">{preview}</span>
        </div>
        <article data-theme="light" aria-label={label} style={{ width: '100%', maxWidth: 600, background: '#ffffff', color: ink, border: '1px solid #e0e0e7' }}>
          <div style={{ padding: '32px 32px 24px', borderBottom: '1px solid #e0e0e7' }}>
            <img src="/brand/horizontal-color.svg" alt="Augur" style={{ width: 150, height: 'auto', display: 'block' }} />
          </div>
          <div style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 20 }}>{children}</div>
          <footer style={{ padding: '24px 32px 32px', background: '#f5f5f8', display: 'flex', flexDirection: 'column', gap: 8, font: '400 12px/18px var(--augur-font-secondary)', color: muted }}>{footer}</footer>
        </article>
        <p className="augur-type-metadata muted" style={{ maxWidth: 600, width: '100%' }}>{note}</p>
      </div>
    </div>
  );
}

const link: CSSProperties = { color: ink };

export function EmailPreview({ go }: { go: Go }) {
  return (
    <Frame subject="What shipped across Augur this quarter" preview="Preview text appears here in the inbox list" label="Email preview" back={() => go('editor')}
      note="The email always uses the light palette: many inboxes force their own dark mode, and Deep green on White keeps the button readable either way."
      footer={<>
        <p style={{ margin: 0 }}>You're getting this because you subscribed at augur.net.</p>
        <p style={{ margin: 0 }}><a href="#" style={link}>Unsubscribe</a> · <a href="#" style={link}>Privacy policy</a></p>
        <p style={{ margin: 0 }}>Lituus Foundation · [postal address]</p>
      </>}>
      <span className="augur-type-metadata" style={{ color: muted }}>Q3 2026 progress report</span>
      <h1 style={h1}>What shipped across Augur this quarter</h1>
      <p style={body}>[Summary of the quarter in two or three sentences]</p>
      <h2 style={h2}>What shipped</h2>
      <ul style={{ ...body, paddingLeft: 20 }}><li>[Item and link]</li><li>[Item and link]</li></ul>
      <h2 style={h2}>What is next</h2>
      <p style={body}>[What the team is working on, written as "designed to" for anything not live]</p>
      <div style={{ paddingTop: 8 }}><a href="#" style={cta}>Read the full report</a></div>
    </Frame>
  );
}

export function ConfirmEmailPreview() {
  return (
    <Frame subject="Confirm your Augur newsletter subscription" preview="One click to start getting Augur updates. Ignore this if it wasn't you." label="Confirmation email preview"
      note="A one-off transactional email: no unsubscribe link (the address isn't on the list yet), no tracking pixel and no rewritten links. Light palette for the same reason as the newsletter."
      footer={<>
        <p style={{ margin: 0 }}>Sent once, because this address was entered in the sign-up form at augur.net.</p>
        <p style={{ margin: 0 }}><a href="#" style={link}>Privacy policy</a></p>
        <p style={{ margin: 0 }}>Lituus Foundation · [postal address]</p>
      </>}>
      <h1 style={h1}>Confirm your subscription</h1>
      <p style={body}>Someone, hopefully you, asked for Augur updates at <strong>{sampleEmail}</strong>. Confirm and we'll start sending progress reports and news about Augur.</p>
      <div style={{ paddingTop: 4 }}><a href="#" style={cta}>Confirm subscription</a></div>
      <p style={small}>The button works for 7 days. If it doesn't open, copy this link into your browser:<br /><a href="#" style={{ ...link, wordBreak: 'break-all' }}>https://newsletter.augur.net/c/[token]</a></p>
      <p style={small}>Didn't ask for this? Ignore this email. You won't be added, and we won't write again.</p>
    </Frame>
  );
}
