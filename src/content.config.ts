import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const result = z.enum(['disaster', 'edible', 'nailed']);

const recipes = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/recipes' }),
  schema: z.object({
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
    // one short line shown on cards
    quote: z.string(),
    // optional photo for the card / hero, path under /public
    photo: z.string().optional(),
    attempts: z.array(
      z.object({
        result,
        title: z.string(),
        note: z.string(),
        photo: z.string().optional(),
      }),
    ),
    rating: z
      .object({ taste: z.number().min(1).max(5), feel: z.string(), again: z.string() })
      .optional(),
    // ingredients and steps exist only once a version actually worked
    ingredients: z
      // pantry: id from src/data/pantry.ts, adds a swap tip and a link to Pantry 101
      .array(z.object({ name: z.string(), us: z.string(), metric: z.string(), pantry: z.string().optional() }))
      .optional(),
    steps: z.array(z.object({ text: z.string(), timerSec: z.number().int().positive().optional() })).optional(),
    wentWrong: z.string().optional(),
  }),
});

export const collections = { recipes };
