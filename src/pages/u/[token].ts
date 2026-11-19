import type { APIRoute } from 'astro';
import { sitePage } from '../../lib/http';
import { checkUnsubscribe, unsubscribe } from '../../lib/subscriptions';

const done = { unsubscribed: 'unsubscribed/', already: 'already-unsubscribed/', invalid: 'unsubscribe-invalid/' } as const;

/** A click on the footer link opens augur.net's page, which asks before unsubscribing. */
export const GET: APIRoute = ({ params }) => {
  const token = params.token ?? '';
  const state = checkUnsubscribe(token);
  const location = state === 'ask' ? `${sitePage('unsubscribe/')}?t=${encodeURIComponent(token)}` : sitePage(done[state]);
  return new Response(null, { status: 303, headers: { Location: location } });
};

/** One-click unsubscribe from the mail app (RFC 8058), or the confirm button on augur.net's page. */
export const POST: APIRoute = async ({ params, request }) => {
  const result = unsubscribe(params.token ?? '');
  const body = await request.text().catch(() => '');
  if (body.includes('List-Unsubscribe=One-Click')) return new Response(result, { status: result === 'invalid' ? 400 : 200 });
  return new Response(null, { status: 303, headers: { Location: sitePage(done[result]) } });
};
