import type { APIRoute } from 'astro';
import { sql } from 'drizzle-orm';
import { db } from '../db/client';

export const GET: APIRoute = () => {
  db().get(sql`SELECT 1`);
  return new Response('ok');
};
