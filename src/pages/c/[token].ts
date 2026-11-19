import type { APIRoute } from 'astro';
import { sitePage } from '../../lib/http';
import { confirm } from '../../lib/subscriptions';

const pages = { confirmed: 'confirmed/', used: 'confirm-used/', expired: 'confirm-expired/', invalid: 'confirm-invalid/' } as const;

/** The link in the confirmation email. Lands on the matching augur.net page. */
export const GET: APIRoute = ({ params }) =>
  new Response(null, { status: 303, headers: { Location: sitePage(pages[confirm(params.token ?? '')]) } });
