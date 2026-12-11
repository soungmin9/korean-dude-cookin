# Korean Dude Cookin'

> Picking up work on this site? Start with [docs/handover.md](docs/handover.md).

A Korean guy's cooking practice log, built with Astro, GSAP, Lenis, Pagefind and Keystatic.
Live at https://koreandudecookin.com (Cloudflare Workers, deploys automatically from `main`).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local site at http://127.0.0.1:4321 **and the writing admin at http://127.0.0.1:4321/keystatic** |
| `npm run build` | Builds the site into `dist/` and creates the search index (the admin is never included) |
| `npm run preview` | Serves the built site locally |
| `npm run check` | Checks every recipe post for SEO, photos, recipe mistakes and AI-sounding writing (`npm run check -- tofu` for one post). Changes nothing. |

The local writing tool (Korean UI) lives in [tools/writer](tools/writer): double-click `글쓰기 시작.bat`.

## Write a recipe (an attempt log)

1. Run `npm run dev` and open **http://127.0.0.1:4321/keystatic**.
2. **Recipes (attempt logs)** → **Add**, or open an existing one.
3. Write the **story** in the big editor in the middle, like a blog:
   - Select text, then use the toolbar: **bold**, *italic*, strike, ✏️ blue pen note, 🖍 highlighter, 🔴 red pen, 🔠 bigger, 🔡 smaller, 🇰🇷 Korean handwriting, headings, lists, quote, divider, image.
   - **+** inserts a 💡 tip box, ⚠️ warning box, 🖼 photo row (put 2–3 photos inside for before / after) or 🎬 YouTube video.
   - Every photo becomes a taped polaroid on the site. Its **title** becomes the handwritten caption.
   - On a narrow window some toolbar buttons move into an overflow menu.
4. Fill in the side panel:
   - **Attempts:** one item per try, with its result (Disaster / Edible / Nailed it). Fail photos go here and show up on the Wall of Shame.
   - **Ingredients** and **Steps:** only once a version actually worked. Without them the page says "No final recipe yet".
   - **Pantry item** on an ingredient adds a "swap?" tip from Korean Pantry 101.
   - **Dude's honest rating:** leave "How it felt" empty to hide the rating.
5. Press **Save**. The file lands in `src/content/recipes/<recipe>.mdoc` and photos in `src/assets/recipes/<recipe>/`.
6. Run `npm run check` (or double-click `글 점검.bat` in the writing tool folder) and fix what it reports. For a review by Claude, ask it to follow [docs/post-check.md](docs/post-check.md).
7. Check it on http://127.0.0.1:4321, then upload: commit and push to GitHub. The live site updates in about 2 minutes.

To add or change a story style: the toolbar button lives in `keystatic.config.tsx`, the tag in `markdoc.config.mjs`, and its look on the site in `src/styles/story.css`. Keep the three in step.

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
