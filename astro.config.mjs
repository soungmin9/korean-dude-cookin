// @ts-check
import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // TODO: replace with your real domain once you buy it (used for canonical URLs and recipe data)
  site: 'https://www.example.com',

  trailingSlash: 'always',
  integrations: [sitemap()],
});