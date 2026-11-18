import { z } from 'zod';

/** Deploy-time configuration. Secrets and per-server values live here; sender details that
 * non-developers change (from name, reply-to, postal address) live in the Settings screen. */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_PATH: z.string().default('./data/newsletter.sqlite'),
  /** Signs confirm and unsubscribe links. At least 32 random characters. */
  APP_SECRET: z.string().min(32),
  /** Where this manager is served, e.g. https://newsletter.augur.net */
  MANAGER_URL: z.url(),
  /** The public site whose pages show confirm and unsubscribe results, e.g. https://www.augur.net */
  SITE_URL: z.url(),
  /** Comma-separated origins allowed to post the signup form. */
  ALLOWED_ORIGINS: z.string().default(''),
  /** `aws` sends through SES. `log` records messages locally and never touches the network. */
  MAIL_TRANSPORT: z.enum(['aws', 'log']).default('log'),
  AWS_REGION: z.string().default('eu-west-1'),
  SES_CONFIGURATION_SET: z.string().default('newsletter'),
  /** Only SNS messages from this topic are accepted on the webhook. */
  SNS_TOPIC_ARN: z.string().default(''),
  /** Stay under the account's SES sending rate (messages per second). */
  SEND_RATE_PER_SECOND: z.coerce.number().positive().default(1),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment:\n${problems}`);
  }
  cached = parsed.data;
  return cached;
}

/** Tests swap the environment between cases. */
export function resetEnv() {
  cached = undefined;
}

export function allowedOrigins(): string[] {
  return env().ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean);
}
