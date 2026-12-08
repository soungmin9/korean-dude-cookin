# Korean Dude Cookin'

A Korean guy's cooking practice log, built with Astro, GSAP, Lenis and Pagefind.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server at http://localhost:4321 (search only works after a build) |
| `npm run build` | Builds the site into `dist/` and creates the search index |
| `npm run preview` | Serves the built site locally |

## Add a recipe (an attempt)

1. Copy a file in `src/content/recipes/` and rename it, e.g. `japchae.md`. The file name becomes the URL: `/recipes/japchae/`.
2. Fill in the fields at the top. Add one entry under `attempts:` per try, with `result: disaster | edible | nailed`.
3. Only add `ingredients:` and `steps:` once a version actually worked. Without them the page says "No final recipe yet".
4. Write the story under the `---` line in normal Markdown.

## Pantry, glossary and voting

- **Korean Pantry 101** (`/pantry/`): edit `src/data/pantry.ts`. Link an ingredient to an item with `pantry: gochujang` in a recipe, and the recipe shows a "swap?" tip from that item.
- **Glossary** (`/glossary/`): edit `src/data/glossary.ts`.
- **Wall of Shame** (`/shame/`): fills itself from every attempt with `result: disaster`.
- **What should I try next?** (`/next/`): edit `src/data/next.ts`. Make a free form (Tally, Google Forms…), paste its link into `VOTE_FORM_URL`, and update each `votes` number by hand. Results bars appear once any vote is above 0.

## Photos

Put photos in `public/photos/` and point to them:

```yaml
photo: /photos/kimchi-fried-rice.jpg          # main photo for the card and page
attempts:
  - result: disaster
    photo: /photos/kimchi-fried-rice-1.jpg  # optional photo of a single attempt
```

Until a photo exists, the site shows the dish's Korean name on a coloured print instead.

## Before going live

- Replace `site` in `astro.config.mjs` with your real domain.
- Review `src/pages/privacy.astro` before applying for AdSense.
- The six recipes, numbers and stories are sample content. Replace them with your own attempts.
