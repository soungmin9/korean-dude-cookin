// @ts-check
import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';

import markdoc from '@astrojs/markdoc';

// The Keystatic admin (/keystatic) needs a server, but the live site is fully static.
// So the admin is only mounted while you run `npm run dev` on your own computer,
// and the production build (Cloudflare) never includes it.
const isDev = process.argv.includes('dev');

// https://astro.build/config
export default defineConfig({
  // the live address (used for canonical URLs, the sitemap, robots.txt and recipe data)
  site: 'https://koreandudecookin.com',

  // pages end in "/" on the live site; the admin's own routes (/keystatic/..., /api/keystatic/...) don't,
  // so the rule is relaxed while the admin is running
  trailingSlash: isDev ? 'ignore' : 'always',
  integrations: [sitemap({ filter: (page) => !page.includes('/keystatic') }), ...(isDev ? [react(), keystatic()] : []), markdoc()],
});