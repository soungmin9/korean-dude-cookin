import { getCollection, type CollectionEntry } from 'astro:content';

export type Place = CollectionEntry<'places'>;
export type Verdict = 'worth' | 'solid' | 'once';

export const VERDICT_LABEL: Record<Verdict, string> = {
  worth: 'Worth the line',
  solid: 'Solid',
  once: 'Once is enough',
};
/** reuses the recipe stamp colours: green / mustard / red */
export const VERDICT_TONE: Record<Verdict, 'nailed' | 'edible' | 'disaster'> = {
  worth: 'nailed',
  solid: 'edible',
  once: 'disaster',
};

export const MENU_TAG: Record<string, string> = {
  budget: 'Cheapest way in',
  popular: 'Most ordered',
  mine: 'What I had',
  splurge: 'Go big',
};

/** official Seoul subway line colours */
export const LINE: Record<string, { label: string; color: string }> = {
  '1': { label: '1', color: '#0052A4' },
  '2': { label: '2', color: '#00A84D' },
  '3': { label: '3', color: '#EF7C1C' },
  '4': { label: '4', color: '#00A5DE' },
  '5': { label: '5', color: '#996CAC' },
  '6': { label: '6', color: '#CD7C2F' },
  '7': { label: '7', color: '#747F00' },
  '8': { label: '8', color: '#E6186C' },
  '9': { label: '9', color: '#BDB092' },
  airport: { label: 'A', color: '#0090D2' },
  gyeongui: { label: 'K', color: '#77C4A3' },
  sinbundang: { label: 'S', color: '#D4003B' },
  suin: { label: 'K', color: '#F5A200' },
};

/** Drafts show while developing (npm run dev) or when SHOW_DRAFTS=1 is set for a local check build; never on the live site. */
const showDrafts = import.meta.env.DEV || process.env.SHOW_DRAFTS === '1';

export async function getPlaces(): Promise<Place[]> {
  const all = await getCollection('places', (p) => showDrafts || !p.data.draft);
  return all.sort((a, b) => a.data.title.localeCompare(b.data.title));
}

export const won = (n: number) => `₩${n.toLocaleString('en-US')}`;

export function mapLinks(d: Place['data']) {
  const q = `${d.korean} ${d.address}`;
  return {
    naver: d.naverUrl || `https://map.naver.com/p/search/${encodeURIComponent(d.korean + ' ' + d.address.split(' ').slice(0, 3).join(' '))}`,
    google: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`,
  };
}

export const verdictOf = (d: Place['data']): Verdict | null => (d.verdict ? d.verdict : null);
