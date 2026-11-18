import type { APIRoute } from 'astro';
import { handleSnsPost } from '../../lib/sns';

/** SNS posts SES bounce, complaint and delivery events here. */
export const POST: APIRoute = async ({ request }) => {
  const { status, note } = await handleSnsPost(await request.text());
  if (status >= 400) console.warn(`[hooks/ses] ${status} ${note}`);
  return new Response(note, { status });
};
