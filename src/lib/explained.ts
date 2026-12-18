import { getCollection, type CollectionEntry } from 'astro:content';

export type Explainer = CollectionEntry<'explained'>;
export type Category = Explainer['data']['category'];

/** label, default emoji and card colour for each category (colours come from global.css) */
export const CATEGORY: Record<Category, { label: string; emoji: string; bg: string; fg: string }> = {
  'eating-out': { label: 'Eating out', emoji: '🥢', bg: 'var(--red)', fg: '#fffdf8' },
  home: { label: 'Home cooking', emoji: '🍳', bg: '#f2c14e', fg: 'var(--ink)' },
  drinks: { label: 'Drinks', emoji: '🍶', bg: 'var(--pen)', fg: '#fffdf8' },
  ingredients: { label: 'Ingredients', emoji: '🌶️', bg: 'var(--green)', fg: '#fffdf8' },
  culture: { label: 'Food culture', emoji: '🍚', bg: 'var(--ink)', fg: 'var(--paper)' },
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

export const emojiOf = (e: Explainer) => e.data.emoji || CATEGORY[e.data.category].emoji;

export const fmtDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
