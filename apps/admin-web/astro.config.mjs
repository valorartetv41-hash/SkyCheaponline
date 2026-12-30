import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  integrations: [react()],
  base: process.env.PUBLIC_BASE_PATH ?? '/',
  server: { host: true, port: 4322 }
});
