// @ts-check
// Static build of the clickable prototype only, for the public preview on Cloudflare.
// It has its own pages folder, so no server routes, middleware or database come along.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  srcDir: './prototype-site',
  outDir: './dist-prototype',
  output: 'static',
  integrations: [react()],
});
