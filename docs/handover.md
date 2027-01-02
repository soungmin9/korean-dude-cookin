# Handover: working on Korean Dude Cookin'

Read this first if you are an AI assistant (or a person) picking up work on this site.
Then read [post-check.md](post-check.md) before writing or publishing any recipe post.
Recent changes are in the **Change log** at the bottom; add a line there whenever you change the site.

## The owner

- Korean, not a developer. **Explain everything in Korean**, in plain words, and say what you
  did and what is not done yet. He prefers you do the work (including commit, push and checking
  the live site) once he asks, and to be asked before anything that changes accounts or money.
- He cooks at home. Started cooking seriously on a diet, because he climbs and wants to climb
  better. Ate a lot of ramyeon and kimchi fried rice as a kid (both parents worked). Goal: make his
  own clam soup (jogae-tang) and kimchi stew to go with soju. All of this is on the About page.
- Public contact email (his choice): soungmin9@gmail.com.

## The site

- https://koreandudecookin.com, English, for American readers. A cooking log: every attempt is
  posted, fails included. A full recipe (ingredients + steps) only once a version is worth making.
- Astro 7 + Markdoc + Keystatic, repo `soungmin9/korean-dude-cookin`, branch `main`.
- Hosting: Cloudflare Workers (`wrangler.jsonc`). **Every push to `main` deploys** in about 2–3
  minutes. Pages are prerendered; only `/keystatic` and `/api/keystatic/*` run on the Worker.
- Commands (in the repo root; on Windows use `npm.cmd`):
  - `npm run dev`: local site at http://127.0.0.1:4321 and the local admin at /keystatic
  - `npm run build`: build + search index (must pass before pushing)
  - `npm run check`: post checker (SEO, photos, recipe mistakes, AI-sounding writing)
- Key files:
  - `src/content/recipes/<slug>.mdoc`: one file per dish; photos in `src/assets/recipes/<slug>/`
  - `src/content.config.ts`: recipe schema; `keystatic.config.tsx`: admin form (Korean labels).
    A new field must be added to both **and** to the writing tool (below).
  - `src/data/pantry.ts` (Pantry 101), `src/data/tags.ts`, `src/data/next.ts` (vote list;
    `VOTE_FORM_URL` is still empty, so voting is not connected)
  - `src/pages/recipes/[id].astro`: recipe page and Google recipe data (JSON-LD)
  - `src/layouts/Base.astro`: head tags (share image, Pinterest verification)
  - `scripts/check-posts.mjs`: the checker; `docs/post-check.md`: the review checklist
  - `src/content/meals/<date>-dinner.mdoc`: **Mom's Table** (/moms-table/), his mom's home meals.
    He sends 1–2 photos and the dish names; photo goes in `src/assets/meals/<slug>/`. Each dish
    gets a numbered dot (`x`/`y` = % from the photo's top-left; check the placement in the
    preview) and a short card. `about` is general info about the dish only; never invent what
    mom put in. `mom:` is only for things he told you. Component: `src/components/MealSpread.astro`.

## Three ways to write a post

1. **Claude writes it (the usual way).** He sends photos and notes in Korean; you write the
   English post. Follow [post-check.md](post-check.md): never invent details, flag guessed numbers,
   avoid AI phrasing, keep his jokes. Resize photos to 1600px on the long side, JPEG quality ~82
   (`sharp`, `.rotate()` first). Chat apps send photos already shrunk to ~2000px; ask for originals
   only if needed. Show him the local page before publishing. **After a new post is live:** ask
   Google to index it (Search Console > URL inspection > Request indexing) and make 1–2 Pinterest
   pins (Easy Korean Recipes for wins, Korean Cooking Fails for fails, Where to Eat in Korea for places). Both need his browser login
   (Claude in Chrome).
2. **Online admin**: https://koreandudecookin.com/keystatic, GitHub login, saves straight to `main`.
   So **always `git pull` before you start**: posts may have arrived from the website.
3. **Writing tool** in `tools/writer/` (local web app on http://127.0.0.1:4400, Korean UI,
   double-click `글쓰기 시작.bat`). It reads and writes the same files in the same format as
   Keystatic and has a one-click publish (pull, commit, push). `글 점검.bat` runs the checker.

## Post format rules (what we settled on)

- Story in Markdoc with the site's blocks: `{% tip %}`, `{% warning %}`, `{% photos %}` (2–3
  photos side by side), text marks `{% pen %}`, `{% highlight %}`, `{% redpen %}`, `{% big %}`,
  `{% ko %}` (Korean handwriting). Every photo has English alt text and a short caption (title).
- Group the ingredient photos at the top of the story. Pair photos in rows when it helps;
  vertical photos are shown narrower automatically.
- Front matter: `status` disaster / edible / nailed; `attempts` (Wall of Shame uses fail photos);
  `rating`; `nutrition` (calories, protein per serving, **estimates**, computed from ingredients);
  `category` (Google recipeCategory); ingredients with both US and metric amounts, `pantry` id
  when a Pantry 101 item fits (adds a "swap?" tip).
- Description 110–155 characters with the dish name. Temperatures in °C with °F.
- **`seoTitle` on every recipe, place and Explained post** (Keystatic: 구글 제목): what Google and the browser
  tab show, used exactly as written. Max 60 characters, plain English words people search (Spanish mackerel,
  not only samchi), true to the post. The on-page title stays the owner's.
- When a Korean ingredient is new, consider adding it to Pantry 101 and linking it.
- **Drawings: "notebook doodle" style + the mascot "the Dude"** (owner's pick, 2026-12-20). Blue ballpoint
  lines (#2447d1), only red pen (#e0452a) and yellow highlighter (#f2c14e) as accents, no text in the
  picture, transparent background. Any person drawn is the Dude: messy hair with one singed curl, a
  crooked grin, red apron with two burn marks. Since 2026-12-20 the Dude is locked by STRICT model
  sheets (owner: he looked like a different person in every picture): `docs/art/dude-model.png` (front,
  3/4, side + 6 expressions) and `docs/art/dude-model-hands.png` (4 common poses). Young adult about
  25, normal proportions (no chibi, no big anime eyes, no stubble), one singed curl, lopsided grin.
  Pass both plus `docs/art/style-sample.png` with `-i` and repeat those traits in the prompt
  (`docs/art/dude-sheet.png` is the older, looser sheet). How to order: `codex exec
  --skip-git-repo-check -m gpt-6.1-sol -s workspace-write --enable image_generation -i docs/art/dude-model.png
  -i docs/art/dude-model-hands.png -i docs/art/style-sample.png - < prompt.txt`. Codex often fails to save the file; the pictures are still
  in `~/.codex/generated_images/<newest folder>/` in the order they were made. Labels go on with
  `{% doodle %}` + `{% note %}` (real text, never drawn by the AI; write each note on 3 lines, see
  `src/components/md/DoodleNote.astro`). Ingredient pictures (Pantry stickers) are the exception: blue
  pen outlines, but the food in its real colours (coloured pencil). Square doodles get `{% doodle size="small" %}` (440px wide;
  Keystatic: 크기 > 작게). A note line must not start with a tag like `{% ko %}`, and a line starting
  with `+ ` becomes a list: write text first. Show him the list of pictures before ordering.
- **Every Explained post gets its own round icon** (`icon` field, Keystatic: 동그란 그림), drawn with Codex
  in the same style as `src/assets/explained/icons/*.png` (pass one of those with `-i`), white background
  made transparent, 600px, saved as `src/assets/explained/<post>/icon.png`. Without it the card falls back
  to the category icon, and same-category cards then look alike on the scrapbook board.
- **Listen buttons play recorded ElevenLabs clips** (his account, connector "ElevenLabs"): voice
  "Jiyun - Warm Korean Narrator" (`8VhJU5k7djO6qvH8aqTO`), model `eleven_v4`, 1 take. A new Korean phrase
  (Explained `phrases`), a new place's taxi card or a new Pantry item needs a clip: generate it, download the mp3 to
  `public/audio/ko/<name>.mp3` and add one line to `src/data/ko-audio.ts` (place key: `korean|address`).
  Without a clip it falls back to the browser voice, which misreads numbers ("2인분").
- Place pages (맛집): **ask him which photos go on top** before publishing. Up to 3 sit at the
  top in a pile (the main `photo` plus up to 2 gallery photos with `top: true`, mostly food); the
  rest show under "More photos". The storefront and menu photos usually go below.

## Accounts and services (all his own; he logs in himself)

| Service | State |
|---|---|
| GitHub | repo above; the online admin uses a GitHub App |
| Cloudflare | Worker `korean-dude-cookin`; runtime secrets `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET` under Settings > Variables and Secrets (not Build); build variable `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`; Web Analytics on |
| Google Search Console | domain property, sitemap `https://koreandudecookin.com/sitemap-index.xml` submitted |
| Bing Webmaster Tools | imported from Search Console, sitemap submitted |
| Pinterest | business account `koreandudecookin`, site verified; boards "Easy Korean Recipes", "Korean Cooking Fails" and "Where to Eat in Korea" (restaurants, made 2026-12-17); make 1–3 pins per new post |

Never ask him to paste passwords or secret keys into a chat. Browser logins are his to do.

## Open items / ideas

- **Old sample recipe addresses** (`public/_redirects`): /recipes/gyeran-jjim, gyeran-mari,
  ganjang-gyeran-bap and kimchi-fried-rice are sent to /recipes/ (302) because Google still shows them.
  When he writes one of these dishes for real, give the post that exact slug and delete its two lines
  in `_redirects` in the same commit, so the post takes over the old address.
- Voting on /next/ needs a form (Google Forms or Tally) and its link in `VOTE_FORM_URL`. Until then
  the "Vote next" links are hidden (nav, footer, Wall of Shame button); the page still exists.
- Google recipe report: the 4 errors are deleted sample posts and will clear by themselves.
  Optional extras left: video, star ratings (only with real reviews), step photos.
- A second potato chip attempt should link to the first (round 1 → round 2).
- Site review (2026-12-12), not fixed yet:
  - No JSON-LD on the homepage (WebSite / Person); recipe pages have it.
  - Footer links are 22px tall on phones (aim for ~44px tap targets).
  - About has no photo; no print style for recipes; no RSS feed, Pin it button or share buttons;
    email signup needs an account (his call).
  - Biggest one: only 2 posts. More posts will help more than any design change.

## Change log

Newest first. **Whoever changes the site (any AI or person) adds a line here** in the same
commit: date, what changed, files. Use `git log` for the full detail.

- 2027-01-02 · Speed, step 1 of the code review. (1) Pictures: `src/components/Pic.astro` puts an AVIF version in front of
  the WebP one; use it instead of `<Image>` for photos and drawings. Card photos also got a middle size and `sizes="auto"`.
  (2) Fonts come from our own site (`fonts` in `astro.config.mjs`, downloaded from Google while building). Gaegu only
  holds the Korean letters found in `src/`; a build adds new ones by itself, the local dev server after a restart.
  (3) Recipe timers count to a clock time, so they stay right after the phone was locked, and the screen stays awake
  while a timer runs or cook mode is on, also after switching apps.
- 2027-01-02 · Page flight: tapping a card makes its photo (Explained: its round sticker) fly to the top of the post,
  and back again with the back button. Browser view transitions, no library; Firefox and people who ask for less motion
  just get the page. The switch-on line is inline in the page head on purpose (from the stylesheet it was read too late).
  A new kind of post page needs `flight` on `<Base>` and `id="flight" data-flight` on its top photo. Posts are also
  fetched while the pointer rests on a card. `src/components/PageFlight.astro`, `src/styles/global.css`, `Base.astro`, the three `[id].astro` pages.
- 2027-01-02 · The old Mom's Table dinner address (404 in Search Console) now goes to the Explained post it became,
  `/explained/korean-home-dinner/`. The other 404s are deleted sample recipes and stay. `public/_redirects`.
- 2027-01-02 · New place **Onryang** (온량, pasta and risotto on Songnidan-gil, Jamsil). His notes and 4 photos (one per dish plus
  pickles, cropped and brightened); prices from the menu he sent; hours from DiningCode, station exits and walking times from
  OpenStreetMap. Taxi-card clip added. `src/content/places/onryang.mdoc`, `src/assets/places/onryang/`, `src/data/ko-audio.ts`.
- 2026-12-31 · New Explained post **Why do Koreans eat tteokguk at New Year's?** Family Seollal story, kid memory and gim tip are
  his; origin, regional bowls and the 2027 date are looked up. 9 Codex pictures with labels, 2 phrase clips.
  `src/content/explained/why-koreans-eat-tteokguk.mdoc`, `src/assets/explained/why-koreans-eat-tteokguk/`.
- 2026-12-29 · New place **Chairu** (차이루, Korean-Chinese near Isu). His notes and 2 photos (brightened, phone
  shadow evened out on the plates at his request); prices from the menu board he sent; hours from DiningCode, nearest exit from
  OpenStreetMap. Taxi-card clip added. `src/content/places/chairu.mdoc`, `src/assets/places/chairu/`, `src/data/ko-audio.ts`.
- 2026-12-29 · Explained posts on phones: the round icon no longer covers the end of the date. It now sits up beside
  the "all questions" link. `src/pages/explained/[id].astro`.
- 2026-12-29 · New Explained post **Spiciest Korean Food: 8 Dishes Even Koreans Find Hot**, from his own notes. Eight dish
  doodles, the top picture and the icon drawn with Codex from real product photos. Buldak's Scoville number links to The Ramen
  Rater, the milk line to Penn State. "Where to start" is Claude's suggestion. Three new Listen clips (Jiyun).
  `src/content/explained/spiciest-korean-food.mdoc`, `src/assets/explained/spiciest-korean-food/`, `src/data/ko-audio.ts`.
- 2026-12-24 · New place **Soupring** (수프링, brunch cafe near Sadang, verdict worth). His 5 photos (cropped, warmed
  and brightened at his request; he picked the chowder for the top) and notes; prices, sets
  and the English name from the menu board he sent; hours and position from DiningCode. Taxi-card clip added.
  `src/content/places/soupring.mdoc`, `src/assets/places/soupring/`, `src/data/ko-audio.ts`.
- 2026-12-24 · **Big screens: less empty space** (owner asked if it was on purpose). The side gutter was 5vw with no cap
  inside a fixed 1240px, so content shrank as the window grew; now content goes up to 1320px (`--gutter`, `--max` in
  `src/styles/global.css`). Post text is centred in recipes and Explained (it sat on the left). Windows up to 1240px
  keep the same width; phones look the same.
- 2026-12-23 · Ssam game: hidden pictures load on the first tap, so the first wrap no longer flashes empty. New
  `public/_headers`: `/_astro/*` cached for a day instead of a year, because the rule also hit 404s (a visitor in the
  middle of a deploy could keep a missing picture for a year).
- 2026-12-23 · **"Wrap your own ssam" game** in the BBQ post (owner: wanted something interactive): tap 6 ingredients
  onto a lettuce leaf, wrap, the Dude eats it in one bite and reacts; "Show me yours" plays the owner's own order.
  Markdoc `{% ssam /%}` (Keystatic: 쌈 싸기), `src/components/md/SsamGame.astro`, 9 Codex doodles in
  `src/assets/ssam/`, faces from `src/assets/mixer/`. The jokes about too much garlic, too much ssamjang and no meat
  were written by Claude and shown to him.
- 2026-12-23 · **Author box "Who made this?"** at the end of every recipe, place and Explained post, above the
  suggested posts (owner picked option A). One sentence per kind of post, taken from the About page: if About
  changes, check `src/components/AuthorBox.astro` too. This was the last of the 4 design steps from the review of
  20 food sites; next he focuses on new posts (gyeran-jjim first), comments/newsletter/social later.
- 2026-12-23 · **Posts linked to each other** (owner; the 4 place pages had no links to other posts). Automatic:
  place pages end with "Good to read before you go" (Explained posts that list the place under `places:`, else the
  eating-out guides) and "More places I ate at" (same area first); a recipe's "More attempts" shows the ones
  sharing tags first. Plus 10 links on words already in the posts. When writing a post, link 1-3 words like that,
  and list the places in an Explained post. `src/pages/eat/[id].astro`, `src/pages/recipes/[id].astro`.
- 2026-12-23 · **Homepage picture tiles "What are you after?"** (owner picked option B): 20 minutes or less, Got
  eggs?, Eating out in Korea, My disasters. On phones they come right after the headline, before the polaroids;
  on wide screens in a row under the hero. Counts are automatic and an empty tile hides itself. New links:
  `/recipes/?f=time:20` (any filter key works) and `/explained/?topic=eating-out`. `src/components/HomeTiles.astro`,
  `src/assets/home/` (2 Codex doodles), `src/pages/index.astro`, `src/pages/recipes/index.astro`,
  `src/pages/explained/index.astro`, `src/components/RecipeCard.astro`.
- 2026-12-23 · **Recipe page on phones: new first screen** (owner picked option A after a review of 20 food
  sites). Up to 640px: title, 4:3 photo, one line of numbers, red "Jump to recipe" (only when there is a
  recipe), then the description. Difficulty, burned and the estimate note moved into the recipe card there.
  Wider screens unchanged. `src/pages/recipes/[id].astro`. Next ideas from that review, in order: 4 picture
  tiles on the homepage, links between recipes, places and Explained, an author box, then comments/newsletter.
- 2026-12-22 · **Search titles rewritten** (owner). New optional `seoTitle` on recipes, places and Explained,
  set on all 12 posts; page headings unchanged. Search Console then: 96 impressions, 1 click, average
  position 20.6 (Dec 7-20), so compare from here. `src/content.config.ts`, `keystatic.config.tsx`,
  `src/layouts/Base.astro`, the 3 `[id].astro` pages, `scripts/check-posts.mjs`, `tools/writer/` (which now
  also keeps `photoSize`; it used to drop it on save).
- 2026-12-22 · Mom's Table menu and footer links removed for good (owner; they still showed in the dev
  preview, which counts drafts). `src/layouts/Base.astro`. Pantry: more space under each Listen button.
- 2026-12-22 · **Pantry 101: Listen button on every ingredient** (owner). 16 more Jiyun clips of the
  Korean names (`public/audio/ko/pantry-*.mp3`, keys in `src/data/ko-audio.ts`); `src/pages/pantry.astro`
  now loads `ShowSay` and each card is a `data-ko` host.
- 2026-12-22 · **Recorded Korean voice for Listen** (owner: the browser voice read 삼겹살 2인분 wrong, and he
  wanted ElevenLabs). 16 clips (12 Explained phrases + 4 taxi cards), voice Jiyun (his pick of 9),
  ~200 credits. `src/data/ko-audio.ts`, `public/audio/ko/*.mp3`, `data-audio` in
  `src/pages/explained/[id].astro` and `src/pages/eat/[id].astro`; `src/components/ShowSay.astro` plays the
  clip and falls back to the browser voice when there is none.
- 2026-12-22 · **Meljeot (멜젓) added to Pantry 101** with a Codex sticker (`src/data/pantry.ts`,
  `src/assets/pantry/meljeot.png`), linked from the BBQ post (`pantry: meljeot` + a text link). Pantry's
  "Used in" now also lists Explained posts that name the item under `pantry:` (`src/pages/pantry.astro`).
  BBQ post: the owner adds a splash of soju to the meljeot with the garlic and chili.
- 2026-12-22 · Explained cards: polaroid picture taken off again (owner); each card shows only the post's
  own round icon. `src/components/QuestionCard.astro`.
- 2026-12-22 · Published Explained post **How do you order at a Korean BBQ restaurant?**
  (`src/content/explained/how-to-order-korean-bbq.mdoc`), all from the owner's own answers (무한리필,
  2-serving minimum, 180 g, ssam, 멜젓, 볶음밥 2개). 6 Codex doodles (lettuce recoloured green at his
  request). **Explained list redesigned as a scrapbook board** (owner's pick after a trends review: card
  colour by category got repetitive as posts pile up): cream cards at alternating tilts, washi tape in the
  category colour, the post's main picture as a polaroid with its own icon stuck on the corner (cards
  without a photo show the icon alone), newest card across the full row. New optional
  `icon` field per post (`src/content.config.ts`, `keystatic.config.tsx`, `iconOf()` in
  `src/lib/explained.ts`); the 3 older posts got their own icons too. Files: `src/components/QuestionCard.astro`,
  `src/pages/explained/index.astro`, `src/pages/explained/[id].astro`, `src/assets/explained/*/icon.png`.
  Home-dinner post: new Dude illustration as its main picture (the real photo moved into the story),
  plus 4 doodles (dish lineup, table map, hangover soup, before/after) and a short "Before and after"
  section built from its existing phrases.
- 2026-12-21 · New recipe **Samchi Steak** (삼치 스테이크, nailed, breakfast). His 13 photos; the 2 plated ones
  cropped and warmed up at his request, pairs cropped to the same shape. He did not time it, so step times
  (skin side ~4 min, butter ~2 min, flipped ~3 min) are typical times from other recipes, said so in a tip.
  Guessed: ~450 kcal / 40 g protein (fish weight unknown, ~200 g), $6. New front-matter option
  `photoSize: small` (Keystatic: 본문 사진 크기 > 작게) shows one post's story photos smaller (he asked for
  this post only): `src/content.config.ts`, `keystatic.config.tsx`, `src/pages/recipes/[id].astro`,
  `src/styles/story.css`. Also: Pinterest board "Where to Eat in Korea" noted (made 2026-12-17).
  Files: `src/content/recipes/samchi-steak.mdoc`, `src/assets/recipes/samchi-steak/`.

- 2026-12-21 · Banchan post, price-tag picture (owner: looked broken): "extra ₩" stuck out of the signs.
  Labels centred on the signs, stray smudges and empty space cut from `pricey-sides.png`. A note's x/y is
  the text's top-left corner, so centre it by eye and check at full width before publishing.
- 2026-12-20 · **The Dude made consistent** (owner, after a picture review: he looked like a different
  person in each drawing). New strict model sheets `docs/art/dude-model.png` and
  `docs/art/dude-model-hands.png` (rule updated under Post format). Redrawn from them: the banchan
  post's top picture, service soup, calling a server, and the kid with corn cheese (now in a small hot
  pan, as the text says; "more, please!" label moved next to the pan). The 4 somaek-mixer faces are now
  cut straight out of dude-model.png (`src/assets/mixer/dude-*.png`).
- 2026-12-20 · **Two interactive features** (owner asked for ideas, picked these):
  1. "Show big" + "Listen" on every Korean phrase card (Explained "Say it in Korean") and on the taxi card
     of each place page. Show big = full-screen Korean for holding up a phone to staff or a driver;
     Listen = the browser reads it in a Korean voice (Web Speech API, free; the button hides when the
     device has no Korean voice). New `src/components/ShowSay.astro` (put once per page; any element
     with `data-ko` gets it), used in `src/pages/explained/[id].astro` and `src/pages/eat/[id].astro`.
  2. **Somaek mixer** in the somaek post: hold buttons to pour soju / beer / cider into a glass, a
     verdict from the owner's own ratios (first glass 1:1 + splash of cider, cider last; then 1:2),
     then tap the chopstick for foam. Markdoc `{% mixer /%}` (Keystatic: 소맥 제조기), file
     `src/components/md/SomaekMixer.astro`; `markdoc.config.mjs`, `keystatic.config.tsx`.
     Same day: the glass, chopstick, tap, foam, 4 Dude faces and the bottle buttons are Codex doodles
     (`src/assets/mixer/`); only the drink level is SVG, clipped to the glass (inside measured in
     glass.png pixels, `GLASS` in the component; re-measure if glass.png changes). A tap pours half a
     soju glass, holding keeps pouring; the chopstick tap mixes the layers. Live alcohol % with brand
     picks (owner's idea), checked 2026-12-20: Chamisul Fresh / Chum Churum / Jinro / Saero 15.7%,
     Chamisul Original 20.1%, Cass 4.5%, Terra 4.6%, Kelly 4.5%, plus an "Other %" box. Hite left out
     (only old, conflicting numbers). These change; re-check now and then (`SOJU`, `BEER` in the file).
     2026-12-21: tapping turns the whole drink cloudy white, then it clears from the bottom up and
     leaves thick foam (owner pointed to a YouTube short, "소맥 젓치기").
     2026-12-21, later: the hit was rebuilt after a frame-by-frame look at that video (owner: "no feeling
     of a hit"). One hand holds the upright chopstick, the other hits it FROM THE SIDE (owner chose this
     over hitting the top; the post's sentence and tap-steps.png were changed to match). `scene(n, t)`
     in SomaekMixer.astro draws hit n at t ms: wind up, fast swing, short freeze, ringing stick and
     shaking glass, milky colour bursting from the tip, foam climbing to the rim, clearing from the
     bottom. One press plays two hits,
     1.4 s apart as in the video (owner's choice): half mixed, then all white. "Tak" sound made with Web Audio + an on/off button.
     Milky colour is cream on purpose (pure white looks like an empty glass on the card). To check a
     single frame in the browser console: `document.querySelector('.mx').mxScene(2, 900)`.
     New art: `src/assets/mixer/strike-hand.png`, `hold-hand.png` (lines thickened after Codex).
     Then the foam (owner: looked off): the cloud picture over a white area read as an empty gap, so
     foam.png is gone and `drawFoam()` draws one body in code: outlined uneven top that wobbles, side
     hatching, scattered bubbles that swell and pop, a hand-drawn line between foam and drink.
     Code check before publishing (same day): a swipe that starts on a bottle now scrolls the page and
     pours nothing; pouring works from a plain click (screen readers); emptying "Other %" returns to the
     first brand; svg ids differ per mixer; drinking-age note added; "Listen" shows a note when the
     device stays silent. All brand % confirmed in news (Saero Jan, Jinro Feb, Chamisul Fresh June, Chum
     Churum Sept 2026; Kelly 4.5). Do not write `font: 700 16px/1 inherit`: browsers drop the whole line.
- 2026-12-20 · Pantry item stickers redrawn in **real food colours** (owner: blue soy sauce, seaweed and
  chives don't show what the food looks like). Blue pen outlines stay; the food is coloured in with
  soft coloured pencil. Exception to the blue-pen-only rule, for ingredient pictures only. The header
  picture (the Dude) stays blue. Files: `src/assets/pantry/*.png` (all but hero.png).
- 2026-12-20 · **Pantry 101 pictures** (owner's idea). Codex drew 16 notebook doodles: a header picture
  (the Dude in a grocery aisle, confused between two look-alike tubs) and one per item, shown as a round
  tilted sticker at the top right of each card. Pictures are picked up by file name, so a new pantry item
  gets its picture by adding `src/assets/pantry/<item id>.png` (no picture = no sticker). Files:
  `src/pages/pantry.astro`, `src/assets/pantry/`.
- 2026-12-20 · **Banchan post pictures** (owner: the picture looked odd, wanted more). Old one had a
  floating chopstick, odd hands, blue spinach and no Dude. Codex drew 6 new: new top picture (the Dude
  surprised by a table of banchan), a row of 5 banchan with labels, the Dude as a kid with corn cheese,
  calling a server, pricey sides with "extra ₩" tags, service soup. New `size="small"` option for
  square doodles (`markdoc.config.mjs`, `keystatic.config.tsx`, `src/styles/story.css`). Files:
  `src/content/explained/are-banchan-free.mdoc`, `src/assets/explained/are-banchan-free/`.
- 2026-12-20 · New place **Charlie Jungsik Pocha** (찰리중식포차, Korean-Chinese pub, Isu exit 13;
  verdict worth). His 3 photos (stone-pot jjajang on top, then jjamppong hot pot, fried rice) and
  notes (2nd visit, 7 people, 20 min wait at 7 pm, kiosk, birthday cake candles allowed). Prices and
  corkage from the Naver menu he pasted (Naver Map is blocked for the browser tool; address from
  DiningCode). Hours: only "opens at 5 pm" (closing times differ by source). Files:
  `src/content/places/charlie-jungsik-pocha.mdoc`, `src/assets/places/charlie-jungsik-pocha/`.
- 2026-12-20 · **New drawing style**: notebook doodle + mascot "the Dude" (rules under Post format).
  Redrawn with Codex: the 5 Explained category icons (cards now put them on a round cream sticker; the
  filter chips get a small cream circle), the banchan table and all somaek pictures. New Markdoc tags
  `{% doodle %}` (picture straight on the page, no polaroid) and `{% note x y to tone %}` (handwritten
  label + pen line, in % of the picture) in `markdoc.config.mjs`, `keystatic.config.tsx`,
  `src/components/md/DoodleNote.astro`, `src/styles/story.css`. A one-line `{% note %}...{% /note %}`
  broke the build ("missing closing") because Astro blanks the front matter with spaces; 3 lines works.
- 2026-12-20 · Published Explained post **How do Koreans make somaek?** (`src/content/explained/how-to-make-somaek.mdoc`)
  from the owner's notes: first glass soju 1 : beer 1 : a splash of cider (cider last, one shot), then
  soju 1 : beer 2 to sip; chopstick tap; Chamisul + Cass or Terra ("Tesla"); order by brand; manners.
- 2026-12-19 · Search Console: 76 impressions, 0 clicks, average position 24.9 (Dec 7–17). 22 of
  the 76 went to 4 deleted sample recipes that returned 404. New `public/_redirects` sends them to
  /recipes/ (302, temporary, so a real post can take the address later; see Open items).
- 2026-12-19 · Place pages: up to 3 photos in a pile at the top (owner: one looked empty). Gallery
  photos with the new `top` checkbox (Keystatic: 맨 위에 올리기, max 2) sit square and tilted over the
  main photo's bottom corners; the rest stay under "More photos". A tap on a photo behind brings it
  to the front, a tap on the front one opens the big viewer; with a mouse the photo under it lifts.
  Set now: food photos on top for all 3 places; Chobap Jieum's storefront stays below. Files:
  `src/pages/eat/[id].astro` (`tops`, `moreGallery`, `.hero-pile`), `src/content.config.ts`,
  `keystatic.config.tsx`, the 3 place files. Rule added: ask him which photos go on top.
- 2026-12-19 · Place pages: tap a photo to see it big and uncropped (new `src/components/Lightbox.astro`,
  `<Photo zoom />` in `src/pages/eat/[id].astro`). Close with ✕, Esc or a click outside; ← → keys,
  buttons or a swipe step through the photos; the caption shows under the photo. Same day, owner: too
  big, so the photo is now at most 860px wide and 72% of the screen (max 760px) tall.
- 2026-12-18 · Maps (`src/components/PlaceMap.astro`, /eat/ and each place): the mouse wheel now zooms after
  you click the map, and stops when the mouse leaves it (so scrolling the page never gets stuck).
  Scrolling over the map before a click shows "Click the map to zoom with the scroll wheel".
- 2026-12-18 · **Drawn icons replace emoji in Explained** (owner: the 🥢 emoji looked cheap on Windows).
  5 category stickers + a banchan table illustration made with the owner's Codex CLI (ChatGPT plan,
  `codex exec -m gpt-6.1-sol --enable image_generation`; gpt-6.2-sol is refused for ChatGPT
  accounts). Style prompt: bold wobbly black outline, flat site colours, no text, transparent.
  Files: `src/assets/explained/icons/*.png`, `src/assets/explained/are-banchan-free/illustration.jpg`;
  `CATEGORY[].icon` + `iconOf()` in `src/lib/explained.ts`; QuestionCard, chips and the post sticker
  (now cream) use them. The per-post `emoji` field is kept but no longer shown.
- 2026-12-18 · Photo fixes: Explained post photo was stretched tall (the <img> had no `height: auto`)
  and too wide; now max 620px, sizes up to 1280px for sharp phones (`src/pages/explained/[id].astro`).
  Photo.astro and StoryPhoto.astro now compress at quality 85 instead of the default. Full image
  check: no other stretched or upscaled photos; all source photos came through a messenger
  (1600px, compressed), so ask the owner for originals for new posts.
- 2026-12-18 · Published Explained post **Are side dishes (banchan) free in Korea?**
  (`src/content/explained/are-banchan-free.mdoc`, was a sample draft). Owner's points: pricier
  sides (yangnyeom-gejang, gamja-jeon) now cost extra at some places, check the menu; hoetjip corn
  cheese always cost extra; leaving banchan is fine; his corn-cheese childhood story. Links the 3
  places for "service". No photo. Later the same day: added that some places now let you add banchan on the ordering kiosk (owner).
- 2026-12-18 · **Mom's Table folded into Explained** (owner: the separate section felt too
  complicated). New draft post `src/content/explained/korean-home-dinner.mdoc` ("What does a normal
  Korean dinner at home look like?") reuses the 2026-12-14 dinner photo and dish texts as a plain
  photo + list (no tap dots). The meal entry is now `draft: true`, so `/moms-table/` pages, the
  homepage section, menu/footer links (`hasMeals` in Base.astro) and sitemap entries
  (`astro.config.mjs`) disappear on the live site; the code and Keystatic "엄마 밥상" collection are
  kept, so setting a meal back to published brings it all back. Explained grid is now 3 columns.
  Published the home-dinner post as the first Explained post (so the section is live); the old
  `/moms-table/` page now just links to it.
  Local note: on this Windows PC `pagefind` exits 1 with no output (even `--version`), so
  `npm run build` reports failure after Astro succeeds; Cloudflare's build is not affected.
- 2026-12-18 · New section **Korean Food, Explained** (`/explained/`): the owner's short answers to
  questions visitors have (how to order, drinks, ingredients, food culture). Each post: the question
  as title, a **short answer** box on top (good for Google snippets), the story, optional "Say it in
  Korean" phrase cards, links to recipes / places / Pantry items, Article JSON-LD, a reading
  progress bar. List page: bento grid of coloured question cards (newest is 2×2), topic chips, and
  an "Ask me" card (mailto his public email). Keystatic: "음식 이야기" (new posts start as drafts).
  **The menu/footer link and the sitemap entry only appear once one post is published**
  (`hasExplained` in `src/layouts/Base.astro` and `astro.config.mjs`). `are-banchan-free.mdoc` is a
  **draft with SAMPLE text** for previewing the design: rewrite it in his words or delete it.
  Also: `.ko` text no longer breaks mid-word (`word-break: keep-all`), and the story's 🇰🇷 text
  style is marked not-to-translate. Files: `src/content.config.ts`, `keystatic.config.tsx`,
  `src/lib/explained.ts`, `src/components/QuestionCard.astro`, `src/components/AskCard.astro`,
  `src/pages/explained/*`, `src/layouts/Base.astro`, `astro.config.mjs`, `markdoc.config.mjs`,
  `src/styles/global.css`.
- 2026-12-18 · Korean text is marked `lang="ko" translate="no"` (every `.ko` span, photo labels,
  map popups, Mom's Table dish names, the taxi card's name/address/"여기로 가고 싶어요"), so a visitor's browser
  translation (Chrome etc.) leaves restaurant names and addresses readable for drivers. English
  around them still translates. **New Korean text in pages: use `class="ko"` plus those two
  attributes.** Decided: no machine-translated language versions for now (browser translation
  covers it; revisit per country from analytics, likely Japanese/Chinese for Eat in Korea first).
- 2026-12-17 · New place **Chobap Jieum** (초밥지음, sushi, Hwajeong, Goyang; verdict solid). His 3 photos; menu, prices and hours from Diningcode and recent blog reviews because Naver Map is blocked for the browser tool. Omakase price ₩24,000 (one review said ₩18,000). Files: `src/content/places/chobap-jieum.mdoc`, `src/assets/places/chobap-jieum/`.

- 2026-12-14 · Homepage order: "Where I eat in Korea" now comes before "Mom's Table" (owner's call).
  File: `src/pages/index.astro`.
- 2026-12-14 · New section **Mom's Table** (엄마 밥상): his mom's home dinners from above, with
  numbered dots on each dish. Mouse: hover/click a dot for a card; phones: tap opens a bottom sheet
  with ← →; "Show all names" labels every dish; numbered dish cards under the photo.
  Top-down table photos are turned to **landscape** (no up/down in an overhead shot; fits screens better). Pages
  `/moms-table/` and `/moms-table/<slug>/`, homepage section after "Where I eat in Korea", nav and
  footer link, Keystatic "엄마 밥상" collection. First entry: 2026-12-14 dinner. Files:
  `src/content.config.ts`, `keystatic.config.tsx`, `src/lib/meals.ts`,
  `src/components/MealSpread.astro`, `src/pages/moms-table/*`, `src/pages/index.astro`,
  `src/layouts/Base.astro`.
- 2026-12-14 · New recipe **Crab Egg Drop Soup** (게살스프, nailed, ~400 kcal / 25 g protein
  estimated), `src/content/recipes/crab-egg-drop-soup.mdoc`. Story photo rows with **3 or more photos**
  now show as small same-size thumbnails, 3 across (used for the ingredient photos at the top);
  2-photo rows are unchanged. File: `src/styles/story.css`.
- 2026-12-13 · Homepage "How this works" is now a compact strip: small handwritten label, three
  one-line steps (Try → Fail → Nail it) in one row on wide screens, less padding. File:
  `src/pages/index.astro`.
- 2026-12-13 · Homepage: new **Where I eat in Korea** section under "Fresh off the stove": up to 3
  newest places (by `checked` date) as polaroid cards, chips for what each place page has, an
  "Open the food map" button and a dashed "N spots on my food map" card; a sideways swipe row on
  phones. Kept out of the top photo pile on purpose (that pile is his own cooking). Also fixed the
  hello card, which still said "a tiny kitchen with one pan and a microwave" (not true; he cooks at
  home). File: `src/pages/index.astro`.
- 2026-12-13 · Homepage photo pile: all its photos load right away (`eager`), so on phones the
  second polaroid at the screen edge no longer shows blank for a moment. File: `src/pages/index.astro`.
- 2026-12-12 · Phones: the header is one line (logo + **Menu** button that opens the list; without
  JS the plain list shows), and the homepage shows the photo pile right under "I can't cook. Yet."
  before the paragraph and buttons. "Vote next" links are hidden while `VOTE_FORM_URL` is empty.
  Files: `src/layouts/Base.astro`, `src/pages/index.astro`, `src/pages/shame.astro`.
- 2026-12-12 · Pantry 101: added **soy sauce / ganjang** (now a "Buy these first" item, so that
  group says "Six things"; explains jin-ganjang vs guk-ganjang), **glass noodles / dangmyeon**
  (for japchae on the vote list) and **garlic chives / buchu** (seen at Nakseong Gopchang).
  Files: `src/data/pantry.ts`, `src/pages/pantry.astro`. Recipes can link them with
  `pantry: ganjang | dangmyeon | buchu`.
- 2026-12-12 · Second place: **Nakseong Gopchang** (`src/content/places/nakseong-gopchang.mdoc`,
  photos in `src/assets/places/nakseong-gopchang/`), verdict Worth the line, owner's review in the
  body; dishes a visitor may not know (gopchang, daechang, makchang, seonji, somaek, buchu,
  nurungji) get a one-line English explanation. Owner's rule: **write only what he knows**, so place pages now hide any fact that is
  "unknown" (no more "Not sure" rows) and hours/closed days are left out when sources disagree.
  Stations on two lines get a second badge: new `station.line2` field (Keystatic, schema,
  `src/pages/eat/[id].astro`). Map point taken from Kakao Map.
- 2026-12-12 · New section **Eat in Korea** (`/eat/`): restaurants the owner actually ate at,
  with a map (Leaflet + OpenStreetMap tiles, free, no key), menu picks with ₩ prices, the subway
  exit, a "show this to a taxi driver" card in Korean, and Naver / Google Maps buttons. New
  Keystatic collection **맛집** (`src/content/places/*.mdoc`, photos in `src/assets/places/<slug>/`).
  A place with `draft: true` is hidden on the live site; it shows in `npm run dev` or in a build
  run with `SHOW_DRAFTS=1`. Recipes linked from a place get an "Eat the real thing in Korea" box.
  First place: Sushi Ongi (Worth the line).
  Rule: only places he really visited, only his own photos, prices with the date they were checked.
  Files: `keystatic.config.tsx`, `src/content.config.ts`, `src/lib/places.ts`,
  `src/components/PlaceMap.astro`, `src/components/PlaceCard.astro`, `src/pages/eat/`,
  `src/pages/recipes/[id].astro`, `src/layouts/Base.astro` (nav + footer), `package.json` (leaflet).

- 2026-12-12 · New site icon: "the dude with a frying pan" (soot, bandage, awkward grin, rolled
  omelet in a red pan), chosen by the owner from Codex drafts so foreigners read "cooking" at a
  glance. `public/favicon.svg` replaced; `public/apple-touch-icon.png` rendered from it on paper
  #f5efe3. Rejected before: steaming bowl, burnt egg, polaroid chip, KD note, ramyeon question
  mark, bandaged spatula, ㅋ stamp, dented pot, YET omelet pan.
  Then polished by Codex (take A, "lopsided grin"): skin tone, ears, blush, messy hair, padded
  bandage, cheek soot, gyeran-mari with a spiral end and scallion flecks, pan rim and handle hole.
- 2026-12-12 · Small fixes from a full-site review: counts use singular when 1 (new `plural()`
  in `src/lib/recipes.ts`; home, all attempts, Wall of Shame, About); US spelling (favorite,
  savory, color) in `src/data/pantry.ts`, `src/data/glossary.ts`, `src/pages/next.astro`;
  `public/apple-touch-icon.png` (180px, from favicon.svg) linked in `src/layouts/Base.astro`;
  search shows "Searching…" and starts loading the index when the box is clicked
  (`src/pages/search.astro`).
- 2026-12-12 · Homepage small fixes (`src/pages/index.astro`): "1 times burned" → "1 time
  burned" (plural only when not 1); hero button "Latest attempt log" → "Latest recipe" (it links
  to the newest post that has a recipe); "hover a dish to peek at it" hidden on touch screens and
  small screens, where the peek does not work; homepage description shortened to 123 characters
  (removed "Beginner-friendly Korean home cooking.").
