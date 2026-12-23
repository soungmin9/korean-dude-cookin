import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/* Recipes are written in the Keystatic admin (keystatic.config.ts) or by hand.
   Keystatic writes empty optional fields as null or "", so those fields accept both. */

const result = z.enum(['disaster', 'edible', 'nailed']);

const recipes = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdoc}', base: './src/content/recipes' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      // title for Google and the browser tab only (max 60 characters); empty = made from the title
      seoTitle: z.string().nullish(),
      korean: z.string(),
      romanized: z.string(),
      description: z.string(),
      publishDate: z.coerce.date(),
      status: result,
      burned: z.number().int().min(0),
      timeMin: z.number().int().positive(),
      costUsd: z.number().positive(),
      servings: z.number().int().positive(),
      difficulty: z.number().int().min(1).max(3),
      tags: z.array(z.string()),
      // Google recipeCategory, e.g. Breakfast; '' when not set
      category: z.string().nullish(),
      // one short line shown on cards
      quote: z.string(),
      // photos live in src/assets/recipes/<recipe>/ and are resized and compressed at build time
      photo: image().nullish(),
      attempts: z.array(
        z.object({
          result,
          title: z.string(),
          note: z.string(),
          photo: image().nullish(),
        }),
      ),
      // Keystatic saves an untouched rating as {} — the page only shows it once "feel" is filled in
      rating: z
        .object({ taste: z.number().min(1).max(5).nullish(), feel: z.string().nullish(), again: z.string().nullish() })
        .nullish(),
      // estimated per serving; Keystatic saves an empty one as {}
      nutrition: z
        .object({ calories: z.number().int().positive().nullish(), protein: z.number().nonnegative().nullish() })
        .nullish(),
      // ingredients and steps exist only once a version actually worked
      // pantry: id from src/data/pantry.ts, adds a swap tip and a link to Pantry 101
      ingredients: z
        .array(z.object({ name: z.string(), us: z.string(), metric: z.string(), pantry: z.string().nullish() }))
        .nullish(),
      steps: z
        .array(z.object({ text: z.string(), timerSec: z.number().int().positive().nullish() }))
        .nullish(),
      wentWrong: z.string().nullish(),
      // 'small': this post's story photos are shown smaller (owner's call, samchi steak 2026-12-21)
      photoSize: z.enum(['normal', 'small']).catch('normal').default('normal'),
    }),
});

/* Restaurants for "Eat in Korea" (/eat/). Only places the owner actually ate at.
   draft: true hides a place from the live site until the verdict and one-liner are written. */
const yesNo = z.enum(['yes', 'no', 'unknown']).catch('unknown');

const places = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdoc}', base: './src/content/places' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      // title for Google and the browser tab only (max 60 characters); empty = made from the title
      seoTitle: z.string().nullish(),
      draft: z.boolean().default(false),
      korean: z.string(),
      emoji: z.string().nullish(),
      cuisine: z.string(),
      area: z.string(),
      city: z.string(),
      verdict: z.enum(['worth', 'solid', 'once', '']).nullish(),
      quote: z.string().nullish(),
      description: z.string(),
      visited: z.coerce.date().nullish(),
      checked: z.coerce.date(),
      photo: image().nullish(),
      // top: shown with the main photo at the top of the page (up to 2, so 3 in all); the rest go to "More photos"
      gallery: z.array(z.object({ photo: image(), caption: z.string().nullish(), top: z.boolean().nullish() })).nullish(),
      address: z.string(),
      lat: z.number(),
      lng: z.number(),
      naverUrl: z.string().nullish(),
      station: z
        .object({
          line: z.string().nullish(),
          line2: z.string().nullish(),
          name: z.string().nullish(),
          korean: z.string().nullish(),
          exit: z.string().nullish(),
          walkMin: z.number().int().nullish(),
        })
        .nullish(),
      hours: z.string().nullish(),
      priceRange: z.string().nullish(),
      facts: z
        .object({ card: yesNo, kiosk: yesNo, englishMenu: yesNo, solo: yesNo, reservation: yesNo })
        .partial()
        .nullish(),
      menu: z
        .array(
          z.object({
            name: z.string(),
            korean: z.string().nullish(),
            price: z.number().int(),
            note: z.string().nullish(),
            tag: z.enum(['budget', 'popular', 'mine', 'splurge', '']).nullish(),
          }),
        )
        .nullish(),
      tips: z.array(z.string()).nullish(),
      recipes: z.array(z.string()).nullish(),
    }),
});

/* "Mom's Table" (/moms-table/): photos of dinners the owner's mom cooked.
   Each dish gets a numbered dot on the photo (x/y in % of the photo) and a short card.
   Dish facts are general ("what this dish is"), never guesses about how mom made it;
   anything mom-specific goes in `mom`, and only when the owner said it. */
const meals = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdoc}', base: './src/content/meals' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      draft: z.boolean().default(false),
      date: z.coerce.date(),
      meal: z.enum(['breakfast', 'lunch', 'dinner']).catch('dinner'),
      description: z.string(),
      note: z.string().nullish(),
      photos: z.array(z.object({ photo: image(), alt: z.string() })).min(1),
      dishes: z.array(
        z.object({
          name: z.string(),
          korean: z.string(),
          romanized: z.string(),
          say: z.string().nullish(),
          kind: z.enum(['rice', 'soup', 'kimchi', 'side', 'main', 'other']).catch('side'),
          about: z.string(),
          mom: z.string().nullish(),
          spicy: z.number().int().min(0).max(3).catch(0),
          tastes: z.array(z.string()).nullish(),
          // which photo (1 = first) and where on it, in % from the top-left corner
          onPhoto: z.number().int().min(1).catch(1),
          x: z.number().min(0).max(100),
          y: z.number().min(0).max(100),
          pantry: z.string().nullish(),
          recipe: z.string().nullish(),
        }),
      ),
    }),
});

/* Korean Food, Explained: short answers to questions visitors have about Korean food (owner writes them). */
const explained = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdoc}', base: './src/content/explained' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      // title for Google and the browser tab only (max 60 characters); empty = made from the title
      seoTitle: z.string().nullish(),
      draft: z.boolean().default(false),
      category: z.enum(['eating-out', 'home', 'drinks', 'ingredients', 'culture']).catch('culture'),
      emoji: z.string().nullish(),
      shortAnswer: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      updated: z.coerce.date().nullish(),
      // own round sticker icon for this post (owner, BBQ post 2026-12-22); empty = the category icon
      icon: image().nullish(),
      photo: image().nullish(),
      photoAlt: z.string().nullish(),
      phrases: z
        .array(z.object({ korean: z.string(), romanized: z.string(), english: z.string() }))
        .nullish(),
      recipes: z.array(z.string()).nullish(),
      places: z.array(z.string()).nullish(),
      pantry: z.array(z.string()).nullish(),
    }),
});

export const collections = { recipes, places, meals, explained };
