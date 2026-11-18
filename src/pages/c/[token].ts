import type { APIRoute } from 'astro';
import { sitePage } from '../../lib/http';
import { confirm } from '../../lib/subscriptions';

/** The link in the confirmation email. Lands on augur.net's confirmed, expired or invalid page. */
export const GET: APIRoute = ({ params }) =>
  new Response(null, { status: 303, headers: { Location: sitePage(`${confirm(params.token ?? '')}/`) } });
