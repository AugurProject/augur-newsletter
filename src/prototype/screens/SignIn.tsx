import type { Go } from '../ui';

export function SignIn({ go, theme, next }: { go: Go; theme: 'dark' | 'light'; next: 'setup' | 'campaigns' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 16px', minHeight: '100%' }}>
      <div className="stack" style={{ width: '100%', maxWidth: 400, gap: 32 }}>
        <img src={theme === 'light' ? '/brand/horizontal-color.svg' : '/brand/horizontal-reversed.svg'} alt="Augur" style={{ width: 150, height: 'auto', display: 'block' }} />
        <div className="stack" style={{ gap: 8 }}>
          <h1 className="augur-type-heading-1">Sign in to the newsletter manager</h1>
          <p className="augur-type-body muted">Only admins added on the server can sign in.</p>
        </div>
        <form className="stack" style={{ gap: 20 }} onSubmit={(e) => { e.preventDefault(); go(next); }}>
          <div className="aug-form-field field">
            <label htmlFor="email" className="augur-type-control">Email</label>
            <input id="email" type="email" autoComplete="off" defaultValue="admin@example.com" className="aug-input augur-type-ui" />
          </div>
          <div className="aug-form-field field">
            <label htmlFor="password" className="augur-type-control">Password</label>
            <input id="password" type="password" autoComplete="off" defaultValue="prototype-password" className="aug-input augur-type-ui" />
          </div>
          <button type="submit" className="aug-button aug-button--default aug-button--lg augur-type-control" style={{ width: '100%' }}>Sign in</button>
        </form>
        <p className="augur-type-metadata muted">Forgot the password? Reset it from the server's command line; there's no email reset, so a stolen inbox can't take over the list.</p>
      </div>
    </div>
  );
}
