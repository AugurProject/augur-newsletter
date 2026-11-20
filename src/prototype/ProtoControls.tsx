/** Floating prototype controls: screen, sample state and theme, kept off the page so each screen shows at its real layout. */
import { Button, Card } from '@augurproject/design-system';
import { useEffect, useRef, useState } from 'react';
import { allRoutes, routes, scenarios, type Route, type Scenario } from './samples';
import { Icon } from './ui';

type Theme = 'dark' | 'light';
type Side = 'left' | 'right';

const KEY = 'proto-controls';
const load = (): { open: boolean; side: Side } => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { open: v.open !== false, side: v.side === 'left' ? 'left' : 'right' };
  } catch { return { open: true, side: 'right' }; }
};
const save = (v: { open: boolean; side: Side }) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };

const svg = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'square', 'aria-hidden': true } as const;
const Glyph = {
  prev: () => <svg width="16" height="16" viewBox="0 0 24 24" {...svg}><path d="M15 5l-7 7 7 7" /></svg>,
  next: () => <svg width="16" height="16" viewBox="0 0 24 24" {...svg}><path d="M9 5l7 7-7 7" /></svg>,
  sliders: () => <svg width="16" height="16" viewBox="0 0 24 24" {...svg}><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>,
  dock: () => <svg width="18" height="18" viewBox="0 0 24 24" {...svg}><rect x="3" y="5" width="18" height="14" /><path d="M9 5v14" /></svg>,
};

export function ProtoControls({ route, scenario, theme, go, setScenario, setTheme }: {
  route: Route; scenario: Scenario; theme: Theme;
  go: (to: Route) => void; setScenario: (s: Scenario) => void; setTheme: (t: Theme) => void;
}) {
  const [state, setState] = useState(load);
  const update = (next: Partial<typeof state>) => setState((s) => { const v = { ...s, ...next }; save(v); return v; });
  const pillRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(state.open);

  // Move focus with the toggle, but not on first render.
  useEffect(() => {
    if (wasOpen.current === state.open) return;
    wasOpen.current = state.open;
    (state.open ? panelRef.current?.querySelector<HTMLElement>('select') : pillRef.current)?.focus();
  }, [state.open]);

  const index = allRoutes.findIndex((r) => r.id === route);
  const current = allRoutes[index];
  const step = (by: number) => go(allRoutes[(index + by + allRoutes.length) % allRoutes.length]!.id);
  const position = `${index + 1} of ${allRoutes.length}`;

  const stepper = (
    <>
      <button type="button" className="icon-btn" aria-label="Previous screen" title="Previous screen" onClick={() => step(-1)}>{Glyph.prev()}</button>
      <button type="button" className="icon-btn" aria-label="Next screen" title="Next screen" onClick={() => step(1)}>{Glyph.next()}</button>
    </>
  );

  return (
    <div className="proto-float" data-theme="dark" data-side={state.side}>
      {state.open ? (
        <Card ref={panelRef} role="region" aria-label="Prototype controls" className="proto-panel"
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); update({ open: false }); } }}>
          <div className="proto-head">
            <div className="stack" style={{ gap: 2, minWidth: 0 }}>
              <span className="augur-type-control">Prototype</span>
              <span className="augur-type-metadata muted">Sample data only. Nothing is saved or sent.</span>
            </div>
            <button type="button" className="icon-btn" aria-label={`Move to the ${state.side === 'right' ? 'left' : 'right'}`} title={`Move to the ${state.side === 'right' ? 'left' : 'right'}`}
              onClick={() => update({ side: state.side === 'right' ? 'left' : 'right' })}>{Glyph.dock()}</button>
            <button type="button" className="icon-btn" aria-label="Hide controls" title="Hide controls (Esc)" onClick={() => update({ open: false })}>{Icon.close(18)}</button>
          </div>

          <label className="proto-field">
            <span className="augur-type-metadata muted">Screen <span aria-hidden="true">· {position}</span></span>
            <span className="proto-select">
              <select className="aug-input augur-type-ui" value={route} onChange={(e) => go(e.target.value as Route)}>
                {routes.map((g) => (
                  <optgroup key={g.group} label={g.group}>
                    {g.items.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                  </optgroup>
                ))}
              </select>
              {stepper}
            </span>
          </label>

          <label className="proto-field">
            <span className="augur-type-metadata muted">Sample state</span>
            <select className="aug-input augur-type-ui" value={scenario} onChange={(e) => setScenario(e.target.value as Scenario)}>
              {scenarios.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>

          <div className="proto-field">
            <span className="augur-type-metadata muted" id="proto-theme">App theme</span>
            <div role="group" aria-labelledby="proto-theme" className="proto-seg">
              {(['dark', 'light'] as const).map((t) => (
                <Button key={t} size="sm" variant="ghost" aria-pressed={theme === t} onClick={() => setTheme(t)}>
                  {t === 'dark' ? 'Dark' : 'Light'}
                </Button>
              ))}
            </div>
          </div>

          <p className="proto-address code muted" aria-label="Where this screen lives">{current?.address}</p>
        </Card>
      ) : (
        <div className="proto-pill" role="region" aria-label="Prototype controls">
          {stepper}
          <button ref={pillRef} type="button" className="proto-pill-label augur-type-control" aria-expanded="false" title="Show prototype controls"
            onClick={() => update({ open: true })}>
            {Glyph.sliders()}
            <span className="proto-pill-text">{current?.label}</span>
            <span className="augur-type-metadata muted">{position}</span>
          </button>
        </div>
      )}
    </div>
  );
}
