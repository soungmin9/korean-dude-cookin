// @ts-check
import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // the live address; change it to your own domain once you connect one
  // (used for canonical URLs, the sitemap, robots.txt and recipe data)
  site: 'https://korean-dude-cookin.soungmin9.workers.dev',

  trailingSlash: 'always',
  integrations: [sitemap()],
});