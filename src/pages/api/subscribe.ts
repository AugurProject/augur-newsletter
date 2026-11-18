import type { APIRoute } from 'astro';
import { rateLimiter } from '../../lib/auth';
import { clientIp, corsHeaders, readForm, sitePage, wantsJson } from '../../lib/http';
import { subscribe } from '../../lib/subscriptions';

const limit = rateLimiter(5, 60_000);

/** The augur.net signup form posts here, as a plain form post or as JSON from its script. */
export const POST: APIRoute = async (ctx) => {
  const cors = corsHeaders(ctx);
  const reply = (result: 'check-inbox' | 'invalid' | 'error', status = 200) =>
    wantsJson(ctx)
      ? Response.json({ result }, { status, headers: cors })
      : new Response(null, { status: 303, headers: { ...cors, Location: sitePage(`${result}/`) } });

  if (!limit(clientIp(ctx))) return reply('error', 429);
  let form: Record<string, string>;
  try {
    form = await readForm(ctx.request);
  } catch {
    return reply('invalid', 400);
  }
  // Bots fill the hidden field; tell them it worked and do nothing.
  if (form.nickname) return reply('check-inbox');
  try {
    const result = await subscribe(form.email ?? '');
    return reply(result, result === 'invalid' ? 422 : 200);
  } catch (error) {
    console.error('[subscribe]', error);
    return reply('error', 503);
  }
};

export const OPTIONS: APIRoute = (ctx) =>
  new Response(null, { status: 204, headers: { ...corsHeaders(ctx), 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type, Accept' } });
