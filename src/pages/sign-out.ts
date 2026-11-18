import type { APIRoute } from 'astro';
import { SESSION_COOKIE, signOut } from '../lib/auth';

export const POST: APIRoute = ({ cookies, redirect }) => {
  signOut(cookies.get(SESSION_COOKIE)?.value);
  cookies.delete(SESSION_COOKIE, { path: '/' });
  return redirect('/sign-in', 303);
};
