import { defineMiddleware } from 'astro:middleware';
import { env } from './env';
import { SESSION_COOKIE, sessionAdmin } from './lib/auth';

/** Paths anyone can reach: the signup API, confirm and unsubscribe links, the SNS webhook, sign-in. */
const PUBLIC = [/^\/api\/subscribe\/?$/, /^\/c\//, /^\/u\//, /^\/hooks\//, /^\/sign-in\/?$/, /^\/healthz\/?$/, /^\/_astro\//, /^\/brand\//, /^\/favicon\.svg$/];

export const onRequest = defineMiddleware(async (ctx, next) => {
  const path = ctx.url.pathname;
  if (PUBLIC.some((p) => p.test(path))) return next();

  // Admin form posts must come from the manager's own pages.
  if (ctx.request.method !== 'GET' && ctx.request.method !== 'HEAD') {
    const origin = ctx.request.headers.get('origin');
    if (origin !== new URL(env().MANAGER_URL).origin) return new Response('Forbidden', { status: 403 });
  }

  const admin = sessionAdmin(ctx.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return ctx.redirect(`/sign-in?next=${encodeURIComponent(path)}`);
  ctx.locals.admin = admin;
  return next();
});
