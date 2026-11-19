import { useState } from 'react';
import { people, subscriberCounts, type Scenario, type SubscriberKey } from '../samples';
import { Button, ConfirmDialog, FilterBar, StickyBar, useStuck } from '../ui';

const filters: [SubscriberKey, string][] = [['confirmed', 'Confirmed'], ['pending', 'Pending'], ['unsubscribed', 'Unsubscribed'], ['bounced', 'Bounced'], ['complained', 'Complained']];

export function Subscribers({ scenario }: { scenario: Scenario }) {
  const sticky = useStuck();
  const [filter, setFilter] = useState<SubscriberKey>('confirmed');
  const [target, setTarget] = useState<string | null>(null);
  const all = people(scenario);
  const rows = all.filter((p) => p.key === filter);
  return (
    <>
      <StickyBar shown={sticky.stuck} title="Subscribers"><Button variant="outline" size="md">Export CSV</Button></StickyBar>
      <div className="screen">
        <header ref={sticky.ref} className="aug-page-header">
          <div className="page-head">
            <div className="stack" style={{ gap: 8, maxWidth: 640 }}>
              <h1 className="augur-type-heading-1">Subscribers</h1>
              <p className="augur-type-body muted">{all.length ? '1,248 people have signed up on augur.net. Only confirmed subscribers receive campaigns.' : 'Everyone who signs up on augur.net lands here after confirming their address.'}</p>
            </div>
            <div className="page-actions"><Button variant="outline" size="lg">Export CSV</Button></div>
          </div>
        </header>

        {all.length > 0 ? (
          <section className="stack" style={{ gap: 16 }} aria-label="Subscriber list">
            <FilterBar label="Filter by status" searchLabel="Search subscribers" placeholder="Search by email address"
              tabs={filters.map(([id, label]) => ({
                id, pressed: id === filter, pick: () => setFilter(id),
                label: <>{label} <span style={{ fontWeight: 400 }} className="muted">{subscriberCounts[id]}</span></>,
              }))} />
            <div className="table-wrap">
              <table className="rtable">
                <thead><tr><th scope="col">Email</th><th scope="col">Status</th><th scope="col">Source</th><th scope="col">Signed up</th><th scope="col" className="end"><span className="sr">Actions</span></th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.email}>
                      <td className="code">{r.email}</td>
                      <td data-label="Status"><span className="augur-type-control">{r.status}</span></td>
                      <td data-label="Source" className="muted">{r.source}</td>
                      <td data-label="Signed up">{r.date}</td>
                      <td className="end"><Button variant="outline" size="sm" className="row-action" aria-label={`Delete data for ${r.email}`} onClick={() => setTarget(r.email)}>Delete data</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="augur-type-metadata muted" style={{ paddingTop: 16 }}>Showing {rows.length} of {subscriberCounts[filter]}. Sample addresses.</p>
            </div>
          </section>
        ) : (
          <section className="aug-empty-state" style={{ padding: '48px 0', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start', borderTop: '1px solid var(--border-quiet)' }}>
            <h2 className="aug-empty-state-title augur-type-heading-2">No subscribers yet</h2>
            <p className="aug-empty-state-description augur-type-body muted" style={{ maxWidth: 560 }}>People appear here once they sign up with the form on augur.net and confirm their address.</p>
          </section>
        )}
      </div>

      <ConfirmDialog open={!!target} onClose={() => setTarget(null)}
        title="Delete this subscriber's data?"
        description={<>Removes <span className="code">{target}</span> and their signup record. The address stays on the suppression list as a one-way hash, so it isn't mailed again by mistake.</>}
        actions={<>
          <Button variant="ghost" size="lg" onClick={() => setTarget(null)}>Cancel</Button>
          <Button variant="destructive" size="lg" onClick={() => setTarget(null)}>Delete subscriber data</Button>
        </>} />
    </>
  );
}
