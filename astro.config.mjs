// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import cloudflare from '@astrojs/cloudflare';

import markdoc from '@astrojs/markdoc';
import { readdirSync, readFileSync, existsSync } from 'node:fs';

// "Korean Food, Explained" stays out of the sitemap until at least one question is published
// (an empty list page is not worth Google's time). Drafts have `draft: true` in their file.
// Same for "Mom's Table" (folded into Explained on 2026-12-18; its entries are drafts now).
const hasPublished = (/** @type {string} */ dir) =>
  existsSync(dir) &&
  readdirSync(dir).some((f) => /\.(md|mdoc)$/.test(f) && !f.startsWith('_') && !/^draft:\s*true\s*$/m.test(readFileSync(`${dir}/${f}`, 'utf8')));
const hasExplained = hasPublished('./src/content/explained');
const hasMeals = hasPublished('./src/content/meals');

// Fonts are downloaded from Google once, while building, and served from our own site (2027-01-02).
// The Korean handwriting font (Gaegu) is huge, so it only gets the Korean letters that appear somewhere in src/:
// one small file instead of up to 14 per page. A build always picks up new letters; the local dev server does
// after a restart (until then a new letter shows in the computer's own Korean font).
const latin = [...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), ...'–—·…“”‘’₩×→←'];
// the title font holds no Korean: every Korean word on the site uses the handwriting font
const titleLetters = [...latin, ...Array.from({ length: 96 }, (_, i) => String.fromCharCode(160 + i))];
const koLetters = (() => {
  const found = new Set(latin);
  for (const f of readdirSync('./src', { recursive: true, encoding: 'utf8' })) {
    if (!/\.(mdoc|md|astro|ts)$/.test(f)) continue;
    for (const ch of readFileSync(`./src/${f}`, 'utf8').match(/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/g) ?? []) found.add(ch);
  }
  return [...found].sort();
})();
// DM Sans stays at two weights on purpose: the styles ask for 500 and 600 in places, and those were always drawn as 400 and 700
const google = fontProviders.google();
/** @type {import('astro/config').AstroUserConfig['fonts']} */
const fonts = [
  { provider: google, name: 'Bagel Fat One', cssVariable: '--font-display', weights: [400], styles: ['normal'], subsets: ['latin'], fallbacks: ['Arial Black', 'system-ui', 'sans-serif'], options: { experimental: { glyphs: titleLetters } } },
  { provider: google, name: 'Caveat', cssVariable: '--font-hand', weights: ['600 700'], styles: ['normal'], subsets: ['latin', 'latin-ext'], fallbacks: ['Comic Sans MS', 'cursive'] },
  { provider: google, name: 'DM Sans', cssVariable: '--font-body', weights: [400, 700], styles: ['normal'], subsets: ['latin', 'latin-ext'], fallbacks: ['system-ui', 'sans-serif'], options: { experimental: { variableAxis: { opsz: [['9', '40']] } } } },
  { provider: google, name: 'Gaegu', cssVariable: '--font-ko', weights: [700], styles: ['normal'], subsets: ['latin', 'korean'], fallbacks: ['Apple SD Gothic Neo', 'Malgun Gothic', 'sans-serif'], options: { experimental: { glyphs: koLetters } } },
];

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

  fonts,

  integrations: [sitemap({ filter: (page) => !page.includes('/keystatic') && (hasExplained || !page.includes('/explained/')) && (hasMeals || !page.includes('/moms-table/')) }), react(), keystatic(), markdoc()],
});
