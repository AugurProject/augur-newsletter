import type { APIContext } from 'astro';
import { allowedOrigins, env } from '../env';

/** Caddy sets X-Forwarded-For; it is the only proxy in front of the app. */
export function clientIp(ctx: APIContext): string {
  return ctx.request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || ctx.clientAddress;
}

export function corsHeaders(ctx: APIContext): Record<string, string> {
  const origin = ctx.request.headers.get('origin');
  return origin && allowedOrigins().includes(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};
}

/** Result pages live on the public site, so they share its look and the manager stays private. */
export const sitePage = (path: string) => `${env().SITE_URL}/newsletter/${path}`;

export const wantsJson = (ctx: APIContext) => (ctx.request.headers.get('accept') ?? '').includes('application/json');

export async function readForm(request: Request): Promise<Record<string, string>> {
  const type = request.headers.get('content-type') ?? '';
  if (type.includes('application/json')) return (await request.json()) as Record<string, string>;
  const form = await request.formData();
  return Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
}
