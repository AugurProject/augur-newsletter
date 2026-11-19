import { useState } from 'react';
import { campaignRows, type Scenario } from '../samples';
import { Button, FilterBar, StickyBar, useStuck, type Go } from '../ui';

const filters = [['all', 'All'], ['draft', 'Drafts'], ['scheduled', 'Scheduled'], ['sent', 'Sent']] as const;

export function Campaigns({ scenario, go }: { scenario: Scenario; go: Go }) {
  const sticky = useStuck();
  const [filter, setFilter] = useState<(typeof filters)[number][0]>('all');
  const all = campaignRows(scenario);
  const rows = filter === 'all' ? all : all.filter((r) => r.kind === filter);
  const newCampaign = () => go('editor');
  return (
    <>
      <StickyBar shown={sticky.stuck} title="Campaigns"><Button size="md" onClick={newCampaign}>New campaign</Button></StickyBar>
      <div className="screen">
        <header ref={sticky.ref} className="aug-page-header">
          <div className="page-head">
            <div className="stack" style={{ gap: 8, maxWidth: 640 }}>
              <h1 className="augur-type-heading-1">Campaigns</h1>
              <p className="augur-type-body muted">Write, schedule and send updates to everyone who signed up on augur.net.</p>
            </div>
            <div className="page-actions"><Button size="lg" onClick={newCampaign}>New campaign</Button></div>
          </div>
        </header>

        {scenario === 'problem' && (
          <section className="notice" aria-labelledby="paused-title">
            <div className="stack" style={{ gap: 4 }}>
              <span className="augur-type-metadata muted">Account status: Paused</span>
              <h2 id="paused-title" className="augur-type-heading-2">AWS paused sending for this account</h2>
              <p className="augur-type-body muted" style={{ maxWidth: 680 }}>The DevCon recap stopped at 431 of 1,190 recipients. Nothing more goes out until AWS lifts the pause. Check the complaint and bounce events, then reply to AWS from the SES console.</p>
            </div>
            <div className="inline"><Button variant="outline" size="md" onClick={() => go('settings')}>Open settings</Button></div>
          </section>
        )}

        {all.length > 0 ? (
          <section aria-label="Campaign list" className="stack" style={{ gap: 16 }}>
            <FilterBar label="Filter by status" searchLabel="Search campaigns" placeholder="Search by name or subject"
              tabs={filters.map(([id, label]) => ({ id, label, pressed: id === filter, pick: () => setFilter(id) }))} />
            <div className="table-wrap">
              <table className="rtable">
                <thead><tr><th scope="col">Campaign</th><th scope="col">Status</th><th scope="col">Audience</th><th scope="col">Date</th><th scope="col" className="end"><span className="sr">Actions</span></th></tr></thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.name}>
                      <td>
                        <div className="stack" style={{ gap: 4 }}>
                          <button type="button" className="row-link" onClick={() => go(row.to)}>{row.name}</button>
                          <span className="augur-type-metadata muted">Subject: {row.subject}</span>
                        </div>
                      </td>
                      <td data-label="Status"><span className="augur-type-control">{row.status}</span></td>
                      <td data-label="Audience" className="muted">{row.audience}</td>
                      <td data-label={row.dateLabel}>
                        <div className="stack" style={{ gap: 6 }}>
                          <span>{row.date}</span>
                          {row.progress && (
                            <>
                              <div className="bar" style={{ width: 160, maxWidth: '100%' }} role="img" aria-label={row.progress}><span style={{ width: row.pct }} /></div>
                              <span className="augur-type-metadata muted">{row.progress}</span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="end"><Button variant="outline" size="sm" className="row-action" onClick={() => go(row.to)}>{row.action}</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length === 0 && <p className="augur-type-body muted" style={{ padding: '32px 0' }}>No campaigns with this status.</p>}
            </div>
          </section>
        ) : (
          <section className="aug-empty-state" style={{ padding: '48px 0', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start', borderTop: '1px solid var(--border-quiet)' }}>
            <h2 className="aug-empty-state-title augur-type-heading-2">No campaigns yet</h2>
            <p className="aug-empty-state-description augur-type-body muted" style={{ maxWidth: 520 }}>Start with a draft. You can write and test it while you finish sending setup from the notice at the top.</p>
            <div className="aug-empty-state-actions" style={{ marginTop: 8 }}><Button variant="secondary" size="md" onClick={newCampaign}>Start a draft</Button></div>
          </section>
        )}
      </div>
    </>
  );
}
