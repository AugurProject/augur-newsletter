/** Every test runs offline: an in-memory database, the log transport, telemetry off. */
import { beforeEach } from 'bun:test';
import { openDb, setDb } from '../src/db/client';
import { resetEnv } from '../src/env';
import { LogMailer, setMailer } from '../src/lib/mailer';

Object.assign(process.env, {
  NODE_ENV: 'test',
  APP_SECRET: 'test-secret-test-secret-test-secret-123',
  MANAGER_URL: 'https://newsletter.example.test',
  SITE_URL: 'https://www.example.test',
  ALLOWED_ORIGINS: 'https://www.example.test',
  MAIL_TRANSPORT: 'log',
  SNS_TOPIC_ARN: 'arn:aws:sns:eu-west-1:123456789012:newsletter',
  ASTRO_TELEMETRY_DISABLED: '1',
  AWS_SDK_JS_SUPPRESS_MAINTENANCE_MODE_MESSAGE: '1',
});

// Nothing may reach the network from a test.
globalThis.fetch = (async (input: unknown) => {
  throw new Error(`Network call in a test: ${String(input)}`);
}) as unknown as typeof fetch;

beforeEach(() => {
  resetEnv();
  setDb(openDb(':memory:'));
  setMailer(new LogMailer());
});
