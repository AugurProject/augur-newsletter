// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import react from '@astrojs/react';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [react()],
  // Public endpoints take cross-site posts (the augur.net form, one-click unsubscribe from mail
  // providers, SNS). The middleware checks the origin of admin form posts itself.
  security: { checkOrigin: false },
  vite: { ssr: { external: ['bun:sqlite'] } },
});
