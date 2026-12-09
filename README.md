# Korean Dude Cookin'

A Korean guy's cooking practice log, built with Astro, GSAP, Lenis, Pagefind and Keystatic.
Live at https://koreandudecookin.com (Cloudflare Workers, deploys automatically from `main`).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local site at http://127.0.0.1:4321 **and the writing admin at http://127.0.0.1:4321/keystatic** |
| `npm run build` | Builds the site into `dist/` and creates the search index (the admin is never included) |
| `npm run preview` | Serves the built site locally |

## Write a recipe (an attempt log)

1. Run `npm run dev` and open **http://127.0.0.1:4321/keystatic**.
2. **Recipes (attempt logs)** → **Add**, or open an existing one.
3. Fill in the form:
   - **Attempts:** one item per try, with its result (Disaster / Edible / Nailed it). Fail photos go here and show up on the Wall of Shame.
   - **Ingredients** and **Steps:** only once a version actually worked. Without them the page says "No final recipe yet".
   - **Pantry item** on an ingredient adds a "swap?" tip from Korean Pantry 101.
   - **Dude's honest rating:** leave "How it felt" empty to hide the rating.
4. Press **Save**. The file lands in `src/content/recipes/` and photos in `src/assets/recipes/<recipe>/`.
5. Check it on http://127.0.0.1:4321, then upload: commit and push to GitHub. The live site updates in about 2 minutes.

Photos can be straight from your phone: the build resizes them and converts them to WebP.
Until a recipe has a photo, it shows the dish's Korean name on a coloured print.

## Pantry, glossary and voting

- **Korean Pantry 101** (`/pantry/`): edit `src/data/pantry.ts`.
- **Glossary** (`/glossary/`): edit `src/data/glossary.ts`.
- **Tags** (filters on `/recipes/`): edit `src/data/tags.ts`. New tags appear in the admin automatically.
- **Wall of Shame** (`/shame/`): fills itself from every attempt marked Disaster.
- **What should I try next?** (`/next/`): edit `src/data/next.ts`. Make a free form (Tally, Google Forms…), paste its link into `VOTE_FORM_URL`, and update each `votes` number by hand. Result bars appear once any vote is above 0.

## Hosting notes

- `wrangler.jsonc` must stay: it keeps the site static on Cloudflare (without it, Cloudflare converts it into a server app and search breaks), holds the custom domain and turns off the old workers.dev address.
- www → root and http → https redirects are set in the Cloudflare dashboard (Rules, SSL/TLS).

## Before applying for AdSense

- Review `src/pages/privacy.astro`.
- The six recipes, numbers and stories are sample content. Replace them with your own attempts and photos.
