import { getCollection, type CollectionEntry } from 'astro:content';

export type Recipe = CollectionEntry<'recipes'>;
export type Result = Recipe['data']['status'];

export const RESULT_LABEL: Record<Result, string> = {
  nailed: 'Nailed it',
  edible: 'Edible',
  disaster: 'Disaster',
};

export const TAG_LABEL: Record<string, string> = {
  '10-min': '10-min meals',
  'one-pan': 'One pan',
  microwave: 'Microwave only',
  rice: 'Rice',
  eggs: 'Eggs',
  spicy: 'Spicy',
  stew: 'Stews',
  ramyeon: 'Ramyeon',
  'street-food': 'Street food',
};

export async function getRecipes(): Promise<Recipe[]> {
  const all = await getCollection('recipes');
  return all.sort((a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime());
}

export function getStats(list: Recipe[]) {
  return {
    recipes: list.length,
    attempts: list.reduce((n, r) => n + r.data.attempts.length, 0),
    burned: list.reduce((n, r) => n + r.data.burned, 0),
    nailed: list.filter((r) => r.data.status === 'nailed').length,
  };
}

/** a stable small tilt per recipe so the wall looks hand-placed but never changes between builds */
export function tilt(id: string, max = 3): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 1000) / 1000) * max * 2 - max;
}

export function fmtTimer(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
