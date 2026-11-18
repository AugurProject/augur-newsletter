/** The send worker: a separate process beside the web server, sharing the SQLite file. */
import { env } from '../src/env';
import { db } from '../src/db/client';
import { finishCampaigns, processBatch, startDueCampaigns } from '../src/lib/sending';

const rate = env().SEND_RATE_PER_SECOND;
db(); // open and migrate before the first tick
let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => { stopping = true; });

console.info(`[worker] started, ${rate} message(s) per second, transport ${env().MAIL_TRANSPORT}`);
while (!stopping) {
  const started = Date.now();
  try {
    startDueCampaigns();
    const r = await processBatch(Math.max(1, Math.floor(rate)));
    if (r.sent || r.retried || r.failed) console.info(`[worker] sent ${r.sent}, retry ${r.retried}, failed ${r.failed}`);
    if (r.paused) console.warn('[worker] SES paused sending; campaign held');
    finishCampaigns();
  } catch (error) {
    console.error('[worker] tick failed', error);
  }
  await Bun.sleep(Math.max(0, 1000 - (Date.now() - started)));
}
console.info('[worker] stopped');
