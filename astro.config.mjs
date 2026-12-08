// @ts-check
import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // the live address (used for canonical URLs, the sitemap, robots.txt and recipe data)
  site: 'https://koreandudecookin.com',

  trailingSlash: 'always',
  integrations: [sitemap()],
});