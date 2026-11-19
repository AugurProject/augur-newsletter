import { report, type Scenario } from '../samples';
import { BackLink, Button, StickyBar, useStuck, type Go } from '../ui';

export function Report({ scenario, go }: { scenario: Scenario; go: Go }) {
  const sticky = useStuck();
  const v = report(scenario);
  const viewEmail = () => go('email');
  return (
    <>
      <StickyBar shown={sticky.stuck} title={v.title}><Button variant="outline" size="md" onClick={viewEmail}>View email</Button></StickyBar>
      <div className="screen">
        <header ref={sticky.ref} className="aug-page-header stack" style={{ gap: 16 }}>
          <BackLink label="Campaigns" onClick={() => go('campaigns')} />
          <div className="page-head">
            <div className="stack" style={{ gap: 8 }}>
              <span className="augur-type-metadata muted">Status: {v.status}</span>
              <h1 className="augur-type-heading-1">{v.title}</h1>
              <p className="augur-type-metadata muted">{v.meta}</p>
            </div>
            <div className="page-actions"><Button variant="outline" size="lg" onClick={viewEmail}>View email</Button></div>
          </div>
        </header>

        {v.inFlight && (
          <section className="panel" aria-label="Send progress">
            <div className="row"><span className="augur-type-control">{v.progressText}</span><span className="augur-type-metadata muted">{v.progressNote}</span></div>
            <div className="bar"><span style={{ width: v.pct }} /></div>
          </section>
        )}

        <section aria-label="Results" className="cols-4">
          {v.stats.map((s) => (
            <div key={s.label} className="stat">
              <span className="augur-type-metadata muted">{s.label}</span>
              <span className="fig">{s.value}</span>
              <span className="augur-type-metadata muted">{s.note}</span>
            </div>
          ))}
        </section>

        <section className="panel" aria-labelledby="health-title">
          <h2 id="health-title" className="augur-type-control">Account health</h2>
          <p className="augur-type-body muted" style={{ maxWidth: 760 }}>{v.health}</p>
        </section>

        <section className="stack" style={{ gap: 16 }} aria-labelledby="bounce-title">
          <div className="row">
            <h2 id="bounce-title" className="augur-type-heading-2">Bounces and complaints</h2>
            <span className="augur-type-metadata muted">Each address here is suppressed before the next send.</span>
          </div>
          <div className="table-wrap">
            <table className="rtable">
              <thead><tr><th scope="col">Address</th><th scope="col">Event</th><th scope="col">Reason from the receiving server</th><th scope="col" className="end">Subscriber status</th></tr></thead>
              <tbody>
                {v.events.map((e) => (
                  <tr key={e.email}>
                    <td className="code">{e.email}</td>
                    <td data-label="Event"><span className="augur-type-control">{e.kind}</span></td>
                    <td data-label="Reason" className="muted">{e.reason}</td>
                    <td data-label="Subscriber status" className="end">{e.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
