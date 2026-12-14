import { getCollection, type CollectionEntry } from 'astro:content';

export type Meal = CollectionEntry<'meals'>;
export type Dish = Meal['data']['dishes'][number];

export const KIND_LABEL: Record<Dish['kind'], string> = {
  rice: 'Rice',
  soup: 'Soup',
  kimchi: 'Kimchi',
  side: 'Side dish',
  main: 'Main',
  other: 'On the table',
};

export const SPICY_LABEL = ['Not spicy', 'A little spicy', 'Spicy', 'Very spicy'];

/** Drafts show while developing or with SHOW_DRAFTS=1, never on the live site (same rule as places). */
const showDrafts = import.meta.env.DEV || process.env.SHOW_DRAFTS === '1';

/** newest first */
export async function getMeals(): Promise<Meal[]> {
  const all = await getCollection('meals', (m) => showDrafts || !m.data.draft);
  return all.sort((a, b) => +b.data.date - +a.data.date);
}

export const mealDate = (d: Date) =>
  d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const mealDateShort = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
