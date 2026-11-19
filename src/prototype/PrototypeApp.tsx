/** The clickable prototype: every screen from the design canvas, on sample data, behind admin sign-in. */
import { useEffect, useState } from 'react';
import { allRoutes, managerRoutes, routes, scenarios, type Route, type Scenario } from './samples';
import { Button, ConfirmDialog, Icon, PortalContext, type Go } from './ui';
import { Campaigns } from './screens/Campaigns';
import { Editor } from './screens/Editor';
import { ConfirmEmailPreview, EmailPreview } from './screens/EmailPreview';
import { Report } from './screens/Report';
import { Settings } from './screens/Settings';
import { Setup } from './screens/Setup';
import { SignIn } from './screens/SignIn';
import { Subscribers } from './screens/Subscribers';
import * as Pub from './public/Pages';
import './prototype.css';

const isRoute = (v: string): v is Route => allRoutes.some((r) => r.id === v);
const readHash = (): Route => {
  const h = typeof location === 'undefined' ? '' : location.hash.slice(1);
  return isRoute(h) ? h : 'signin';
};

const nav: { id: Route; label: string; also: Route[] }[] = [
  { id: 'campaigns', label: 'Campaigns', also: ['editor', 'report', 'email'] },
  { id: 'subscribers', label: 'Subscribers', also: [] },
  { id: 'settings', label: 'Settings', also: ['setup'] },
];

export default function PrototypeApp() {
  const [route, setRoute] = useState<Route>(readHash);
  const [scenario, setScenario] = useState<Scenario>('setup');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState(true);
  const [askSignOut, setAskSignOut] = useState(false);
  const [appEl, setAppEl] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const onHash = () => setRoute(readHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  const go: Go = (to) => {
    const next = to === 'setup-complete' ? 'campaigns' : to;
    if (to === 'setup-complete') setScenario('ready');
    setMenuOpen(false);
    if (location.hash !== `#${next}`) location.hash = next; else setRoute(next);
    appEl?.scrollTo?.({ top: 0 });
    scrollTo({ top: 0 });
  };

  const inShell = managerRoutes.includes(route);
  const address = allRoutes.find((r) => r.id === route)?.address ?? '';

  const screen = (() => {
    switch (route) {
      case 'signin': return <SignIn go={go} theme={theme} next={scenario === 'setup' ? 'setup' : 'campaigns'} />;
      case 'campaigns': return <Campaigns scenario={scenario} go={go} />;
      case 'editor': return <Editor scenario={scenario} go={go} />;
      case 'report': return <Report scenario={scenario} go={go} />;
      case 'email': return <EmailPreview go={go} />;
      case 'subscribers': return <Subscribers scenario={scenario} />;
      case 'settings': return <Settings scenario={scenario} go={go} />;
      case 'setup': return <Setup key={scenario} scenario={scenario} go={go} />;
      case 'confirm-email': return <ConfirmEmailPreview />;
      case 'footer-signup': return <Pub.FooterSignup />;
      case 'confirmed': return <Pub.Confirmed />;
      case 'confirm-used': return <Pub.ConfirmUsed />;
      case 'confirm-expired': return <Pub.ConfirmExpired />;
      case 'confirm-invalid': return <Pub.ConfirmInvalid />;
      case 'unsubscribe': return <Pub.Unsubscribe />;
      case 'unsubscribe-already': return <Pub.UnsubscribeAlready />;
      case 'unsubscribe-invalid': return <Pub.UnsubscribeInvalid />;
    }
  })();

  // augur.net pages always use the site's dark look; the email previews sit on the app theme.
  const pageTheme = inShell || route === 'signin' || route === 'confirm-email' ? theme : 'dark';

  return (
    <div className="proto">
      <div role="toolbar" aria-label="Prototype controls" className="proto-bar">
        <div className="proto-title">
          <strong>Prototype</strong>
          <span>Sample data only. Nothing here is saved or sent.</span>
        </div>
        <label className="proto-field">
          <span>Screen</span>
          <select value={route} onChange={(e) => go(e.target.value as Route)}>
            {routes.map((g) => (
              <optgroup key={g.group} label={g.group}>
                {g.items.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="proto-field">
          <span>Sample state</span>
          <select value={scenario} onChange={(e) => { setScenario(e.target.value as Scenario); setNotice(true); }}>
            {scenarios.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <div role="group" aria-label="App theme" className="proto-seg">
          {(['dark', 'light'] as const).map((t) => (
            <button key={t} type="button" aria-pressed={theme === t} onClick={() => setTheme(t)}>{t === 'dark' ? 'Dark' : 'Light'}</button>
          ))}
        </div>
        <span className="proto-address" aria-label="Where this screen lives">{address}</span>
      </div>

      <div ref={setAppEl} className="app proto-app" data-theme={pageTheme}>
        <PortalContext.Provider value={appEl}>
          {inShell && scenario === 'setup' && notice && (
            <div className="notify" role="region" aria-label="Setup notice">
              <p className="notify-text augur-type-ui"><span style={{ fontWeight: 600 }}>Sending isn't set up yet.</span> <span className="muted notify-more">Finish three steps to send campaigns to subscribers. Drafts and test sends work now.</span></p>
              <div className="notify-cta"><Button variant="outline" size="sm" onClick={() => go('setup')}>Start setup</Button></div>
              <button type="button" className="icon-btn notify-close" aria-label="Dismiss setup notice" title="Dismiss" onClick={() => setNotice(false)}>{Icon.close(18)}</button>
            </div>
          )}
          {inShell ? (
            <div className="shell">
              <nav className="shell-nav" aria-label="Newsletter manager">
                <div className="nav-top">
                  <div className="nav-brand">
                    <span className="augur-type-control" style={{ fontSize: 16, lineHeight: '24px', whiteSpace: 'nowrap' }}>Augur newsletter</span>
                    <span className="augur-type-metadata muted">Campaign manager</span>
                  </div>
                  <button type="button" className="nav-toggle" aria-expanded={menuOpen} aria-controls="nav-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(!menuOpen)}>
                    {menuOpen ? Icon.close(24) : Icon.menu()}
                  </button>
                </div>
                <div id="nav-menu" className="nav-menu" data-open={menuOpen ? 'true' : 'false'}>
                  <div className="nav-links">
                    {nav.map((item) => (
                      <button key={item.id} type="button" className="nav-link" aria-current={item.id === route || item.also.includes(route) ? 'page' : undefined} onClick={() => go(item.id)}>{item.label}</button>
                    ))}
                  </div>
                  <div className="nav-foot">
                    <div className="nav-user">
                      <span className="avatar" aria-hidden="true">A</span>
                      <span className="stack" style={{ gap: 2, minWidth: 0, flex: 1 }}>
                        <span className="augur-type-control nav-user-name">admin@example.com</span>
                        <span className="augur-type-metadata muted nav-user-name">Admin</span>
                      </span>
                      <button type="button" className="icon-btn nav-signout" aria-label="Sign out" title="Sign out" onClick={() => setAskSignOut(true)}>{Icon.signOut()}</button>
                    </div>
                  </div>
                </div>
              </nav>
              <main className="shell-main">{screen}</main>
            </div>
          ) : (
            <div className="proto-page">{screen}</div>
          )}
          <ConfirmDialog open={askSignOut} onClose={() => setAskSignOut(false)} role="alertdialog"
            title="Sign out?"
            description="You'll need your email and password to get back in. Drafts are saved, and scheduled campaigns still go out."
            actions={<>
              <Button variant="ghost" size="lg" onClick={() => setAskSignOut(false)}>Cancel</Button>
              <Button size="lg" onClick={() => { setAskSignOut(false); go('signin'); }}>Sign out</Button>
            </>} />
        </PortalContext.Provider>
      </div>
    </div>
  );
}
