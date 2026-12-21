import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
// one drawn sticker per category (made with Codex image generation, see handover 2026-12-18)
import iconEatingOut from '../assets/explained/icons/eating-out.png';
import iconHome from '../assets/explained/icons/home.png';
import iconDrinks from '../assets/explained/icons/drinks.png';
import iconIngredients from '../assets/explained/icons/ingredients.png';
import iconCulture from '../assets/explained/icons/culture.png';

export type Explainer = CollectionEntry<'explained'>;
export type Category = Explainer['data']['category'];

/** label, drawn icon and card colour for each category (colours come from global.css) */
export const CATEGORY: Record<Category, { label: string; icon: ImageMetadata; bg: string; fg: string }> = {
  'eating-out': { label: 'Eating out', icon: iconEatingOut, bg: 'var(--red)', fg: '#fffdf8' },
  home: { label: 'Home cooking', icon: iconHome, bg: '#f2c14e', fg: 'var(--ink)' },
  drinks: { label: 'Drinks', icon: iconDrinks, bg: 'var(--pen)', fg: '#fffdf8' },
  ingredients: { label: 'Ingredients', icon: iconIngredients, bg: 'var(--green)', fg: '#fffdf8' },
  culture: { label: 'Food culture', icon: iconCulture, bg: 'var(--ink)', fg: 'var(--paper)' },
};

/** Drafts show while developing or with SHOW_DRAFTS=1, never on the live site (same rule as places). */
const showDrafts = import.meta.env.DEV || process.env.SHOW_DRAFTS === '1';

/** newest first */
export async function getExplainers(): Promise<Explainer[]> {
  const all = await getCollection('explained', (e) => showDrafts || !e.data.draft);
  return all.sort((a, b) => +b.data.date - +a.data.date);
}

/** about 220 words a minute, never less than 1 */
export function readMinutes(e: Explainer): number {
  const words = `${e.data.shortAnswer} ${e.body ?? ''}`
    .replace(/\{%[^%]*%\}/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** the drawn icon shown on the card and the post's sticker (the old per-post emoji field is no longer shown) */
export const iconOf = (e: Explainer) => e.data.icon ?? CATEGORY[e.data.category].icon;

export const fmtDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
