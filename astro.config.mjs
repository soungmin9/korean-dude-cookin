// @ts-check
import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import cloudflare from '@astrojs/cloudflare';

import markdoc from '@astrojs/markdoc';
import { readdirSync, readFileSync, existsSync } from 'node:fs';

// "Korean Food, Explained" stays out of the sitemap until at least one question is published
// (an empty list page is not worth Google's time). Drafts have `draft: true` in their file.
// Same for "Mom's Table" (folded into Explained on 2026-12-18; its entries are drafts now).
const hasPublished = (dir) =>
  existsSync(dir) &&
  readdirSync(dir).some((f) => /\.(md|mdoc)$/.test(f) && !f.startsWith('_') && !/^draft:\s*true\s*$/m.test(readFileSync(`${dir}/${f}`, 'utf8')));
const hasExplained = hasPublished('./src/content/explained');
const hasMeals = hasPublished('./src/content/meals');

// The Keystatic admin (/keystatic) runs in two places:
// - on your computer (`npm run dev`): it saves straight into these files (local mode)
// - on the live site: you sign in with GitHub and it saves by committing to the repo (see keystatic.config.tsx)
// Every recipe page is still built ahead of time as plain HTML. Only the admin and its
// sign-in routes (/keystatic/..., /api/keystatic/...) run on Cloudflare as a small server.
const isDev = process.argv.includes('dev');

// https://astro.build/config
export default defineConfig({
  // the live address (used for canonical URLs, the sitemap, robots.txt and recipe data)
  site: 'https://koreandudecookin.com',

  // pages still end in "/" on the live site: Cloudflare adds it (wrangler.jsonc html_handling).
  // Astro's own rule stays relaxed because the admin's sign-in routes (/api/keystatic/...) must not get a "/".
  trailingSlash: 'ignore',

  // pages stay static (prerendered in Node, photos turned into WebP at build time, same as before);
  // the adapter only serves the routes that opt out of prerendering (the admin)
  ...(isDev ? {} : { adapter: cloudflare({ imageService: 'compile', prerenderEnvironment: 'node' }) }),
  // Keystatic keeps its sign-in in cookies, so no session storage (no extra Cloudflare KV) is needed
  session: false,

  integrations: [sitemap({ filter: (page) => !page.includes('/keystatic') && (hasExplained || !page.includes('/explained/')) && (hasMeals || !page.includes('/moms-table/')) }), react(), keystatic(), markdoc()],
});
