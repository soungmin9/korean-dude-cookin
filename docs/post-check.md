# Recipe post final check (for Claude)

Follow this when the cook asks to check, review or proofread a post ("글 점검", "최종점검",
"AI 글 같은지 봐줘"), and before publishing any post you wrote for them.
The site is English for American readers. The cook is Korean, not technical, and talks in Korean:
report in Korean. Fix only what they agree to, except plain mistakes in text you wrote yourself.

## 1. Run the automatic checker

From `site/`: `npm run check -- <part of the file name>` (or `npm run check` for every post;
`writer/글 점검.bat` runs the same with a double-click). It reads the posts and changes nothing.

It covers what a program can see: description length, keyword in the description and first
paragraph, word count, headings, missing or unused photo files, photo size, duplicate photos,
alt text, status vs recipe, °C/°F and the conversion, US/metric amounts, and AI-sounding phrases
and sentence patterns. Fix every ❌, decide on each ⚠️, 💡 are optional.
The phrase list and limits are at the top of `scripts/check-posts.mjs`.

## 2. Check what the program can't

Read the whole `.mdoc` file and open every photo while you do this.

**Facts (most important)**
- Compare every claim with what the cook actually said. List anything invented: times
  ("in thirty seconds"), observations ("the water turned cloudy"), amounts, feelings, people.
  Remove it or ask.
- Numbers the cook didn't give (time, cost, servings, difficulty, taste score, amounts):
  tell them these are guesses.
- Health and calorie claims are written as "I read that…", not as fact.

**Photos**
- Each caption and alt text matches the photo (which bottle is salt and which is pepper,
  left and right). Photos follow the order of the cooking.
- Sideways photos, and photos with a lot of empty space (offer to crop).

**Consistency**
- Attempt note, rating, quote, story and "what went wrong" tell the same story
  (e.g. "none crispy" vs "the burnt bits were the crunchiest").
- Status matches the result: disaster = no recipe yet; edible / nailed = ingredients and steps.
- Steps match the story and the photos; every ingredient in the steps is in the list.

**SEO**
- The title is what Americans would search ("Tofu Egg Scramble", not only the Korean name).
- The description has the main keyword and the hook, under about 155 characters.
- A Korean word gets a short English explanation the first time (matsogeum = Korean seasoned salt).

**Sounds like a person, not AI**
- No rule-of-three fragments ("One potato. One slicer. One air fryer."), no mirrored lines
  ("Wet potatoes steam. Dry potatoes crisp."), no "Not X. Just Y.", no one-word dramatic openers
  ("Water."), no stock phrases ("Here's the thing", "the whole trick", "game changer"), few em dashes.
- Keep the cook's own details and jokes: they are what makes it human. Plain sentences in the
  voice of a guy still learning to cook, short and long mixed.

## 3. Report

In Korean and short: what you fixed (before → after for wording), what you left and why, and the
guessed numbers to confirm. Look at the page on the local site (`npm run dev`, /recipes/<slug>/)
before asking whether to publish.
