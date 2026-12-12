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
      gallery: z.array(z.object({ photo: image(), caption: z.string().nullish() })).nullish(),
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

export const collections = { recipes, places };
