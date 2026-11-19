/** Small pieces shared by the prototype screens. Markup and classes follow the design canvas. */
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle } from '@augurproject/design-system';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Route } from './samples';

export type Go = (to: Route | 'setup-complete') => void;

/** The themed `.app` element, so dialogs portal inside it and keep its theme. */
export const PortalContext = createContext<HTMLElement | null>(null);

const svg = { fill: 'none', stroke: 'currentColor', 'aria-hidden': true } as const;
export const Icon = {
  back: () => <svg width="16" height="16" viewBox="0 0 24 24" strokeWidth="2" {...svg}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>,
  search: (size = 20) => <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="square" {...svg}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>,
  close: (size = 20) => <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="square" {...svg}><path d="M6 6l12 12M18 6L6 18" /></svg>,
  check: (size = 16) => <svg className="ok-icon" width={size} height={size} viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="square" {...svg}><path d="M4.5 12.5l5 5 10-11" /></svg>,
  menu: () => <svg width="24" height="24" viewBox="0 0 24 24" strokeWidth="2" {...svg}><path d="M4 7h16M4 12h16M4 17h16" /></svg>,
  signOut: () => <svg width="18" height="18" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="square" {...svg}><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" /></svg>,
  mail: () => <svg width="20" height="20" viewBox="0 0 24 24" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" {...svg} style={{ color: 'var(--primary)' }}><rect x="3" y="5" width="18" height="14" /><path d="M3 7l9 6 9-6" /></svg>,
  alert: () => <svg width="18" height="18" viewBox="0 0 24 24" stroke="#cf294e" strokeWidth="2" fill="none" aria-hidden="true" style={{ flex: 'none', marginTop: 1 }}><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.5" /></svg>,
};

/** Shows the compact sticky bar once the page header has scrolled out of view. */
export function useStuck() {
  const [stuck, setStuck] = useState(false);
  const observer = useRef<IntersectionObserver | null>(null);
  const ref = useCallback((el: HTMLElement | null) => {
    observer.current?.disconnect();
    if (!el || typeof IntersectionObserver === 'undefined') return;
    observer.current = new IntersectionObserver((entries) => setStuck(!entries[0]!.isIntersecting), { threshold: 0 });
    observer.current.observe(el);
  }, []);
  useEffect(() => () => observer.current?.disconnect(), []);
  return { ref, stuck: stuck ? 'true' : 'false' };
}

export function StickyBar({ shown, title, children }: { shown: string; title: string; children?: ReactNode }) {
  return (
    <div className="sticky-wrap" data-shown={shown}>
      <div className="sticky-bar">
        <span className="augur-type-control sticky-title">{title}</span>
        {children}
      </div>
    </div>
  );
}

export function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <nav aria-label="Breadcrumb" className="aug-page-header-breadcrumb">
      <button type="button" className="back" onClick={onClick}>{Icon.back()}{label}</button>
    </nav>
  );
}

/** Status tabs plus a search field that opens from an icon, as on Campaigns and Subscribers. */
export function FilterBar({ label, searchLabel, placeholder, tabs }: {
  label: string; searchLabel: string; placeholder: string;
  tabs: { id: string; label: ReactNode; pressed: boolean; pick: () => void }[];
}) {
  const [open, setOpen] = useState(false);
  const id = searchLabel.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="filterbar" data-search={open ? 'true' : 'false'}>
      <div role="group" aria-label={label} className="tabs">
        {tabs.map((t) => <button key={t.id} type="button" className="tab" aria-pressed={t.pressed} onClick={t.pick}>{t.label}</button>)}
      </div>
      {open ? (
        <div className="search-box" role="search">
          <label htmlFor={id} className="sr">{searchLabel}</label>
          <span className="search-glyph">{Icon.search(18)}</span>
          <input id={id} type="search" placeholder={placeholder} autoFocus className="aug-input augur-type-ui" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)} />
          <button type="button" className="icon-btn" aria-label="Close search" title="Close search" onClick={() => setOpen(false)}>{Icon.close()}</button>
        </div>
      ) : (
        <button type="button" className="icon-btn" aria-label={searchLabel} title={searchLabel} aria-expanded="false" aria-controls={id} onClick={() => setOpen(true)}>{Icon.search()}</button>
      )}
    </div>
  );
}

/** A confirm dialog built on the design system's Dialog (focus trap, Escape, scrim). */
export function ConfirmDialog({ open, onClose, title, description, children, actions, role }: {
  open: boolean; onClose: () => void; title: string; description: ReactNode; children?: ReactNode; actions: ReactNode; role?: 'alertdialog';
}) {
  const container = useContext(PortalContext) ?? undefined;
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent container={container} role={role} className="dialog">
        <div className="stack" style={{ gap: 8 }}>
          <DialogTitle className="augur-type-heading-2">{title}</DialogTitle>
          <DialogDescription className="augur-type-body muted">{description}</DialogDescription>
        </div>
        {children}
        <div className="dialog-actions">{actions}</div>
      </DialogContent>
    </Dialog>
  );
}

export { Button };
