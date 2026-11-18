import type { APIRoute } from 'astro';
import { sitePage } from '../../lib/http';
import { unsubscribe } from '../../lib/subscriptions';

/** A click on the footer link opens augur.net's page, which asks before unsubscribing. */
export const GET: APIRoute = ({ params }) =>
  new Response(null, { status: 303, headers: { Location: `${sitePage('unsubscribe/')}?t=${encodeURIComponent(params.token ?? '')}` } });

/** One-click unsubscribe from the mail app (RFC 8058), or the confirm button on augur.net's page. */
export const POST: APIRoute = async ({ params, request }) => {
  const result = unsubscribe(params.token ?? '');
  const body = await request.text().catch(() => '');
  if (body.includes('List-Unsubscribe=One-Click')) return new Response(result, { status: result === 'invalid' ? 400 : 200 });
  return new Response(null, { status: 303, headers: { Location: sitePage(`${result}/`) } });
};
