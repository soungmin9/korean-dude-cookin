/* Korean Pantry 101. Recipes link to these by id (ingredient `pantry:` field),
   so the swap tip on a recipe and the pantry page always say the same thing. */
export interface PantryItem {
  id: string;
  name: string;
  korean: string;
  romanized: string;
  what: string;
  taste: string;
  where: string;
  keep: string;
  sub: string;
  essential: boolean;
}

export const PANTRY: PantryItem[] = [
  {
    id: 'gochujang',
    name: 'Gochujang',
    korean: '고추장',
    romanized: 'go-choo-jang',
    what: 'Thick red chili paste made from chili powder, rice and fermented soybeans.',
    taste: 'Spicy, a little sweet, deep and savoury. Salty, so go easy.',
    where: 'Asian grocery stores, the international aisle of big supermarkets, or online. Comes in a red tub.',
    keep: 'Fridge after opening. Lasts for months.',
    sub: 'Sriracha mixed with a little miso and a pinch of sugar. Not the same, but close enough in a pinch.',
    essential: true,
  },
  {
    id: 'gochugaru',
    name: 'Gochugaru',
    korean: '고춧가루',
    romanized: 'go-choo-ga-roo',
    what: 'Korean chili flakes. Coarser, brighter and milder than most chili flakes.',
    taste: 'Fruity heat with a little smokiness.',
    where: 'Asian grocery stores or online, usually in a big bag.',
    keep: 'Freezer or fridge, so it stays red and fresh.',
    sub: 'Mild chili flakes, or sweet paprika with a pinch of cayenne. The colour and heat will be different.',
    essential: true,
  },
  {
    id: 'kimchi',
    name: 'Kimchi',
    korean: '김치',
    romanized: 'kim-chee',
    what: 'Fermented napa cabbage seasoned with chili, garlic and fish sauce.',
    taste: 'Sour, spicy, garlicky. Gets more sour as it ages.',
    where: 'The fridge section of Asian grocery stores and many supermarkets.',
    keep: 'Fridge, always. Older, sour kimchi is best for cooking.',
    sub: 'There is no real swap. In an emergency, sauerkraut with chili flakes gives you the sour crunch.',
    essential: true,
  },
  {
    id: 'sesame-oil',
    name: 'Toasted sesame oil',
    korean: '참기름',
    romanized: 'cham-gi-reum',
    what: 'Oil pressed from toasted sesame seeds. A finishing oil, not for frying.',
    taste: 'Nutty and strong. A few drops are enough.',
    where: 'Most supermarkets. Look for a dark amber colour and the word "toasted".',
    keep: 'A cool, dark cupboard.',
    sub: 'Nothing tastes like it. Better to leave it out than to use plain oil.',
    essential: true,
  },
  {
    id: 'rice',
    name: 'Short-grain rice',
    korean: '쌀',
    romanized: 'ssal',
    what: 'Sticky, short, round rice. The base of almost every Korean meal.',
    taste: 'Mild, slightly sweet, sticky enough to eat with chopsticks.',
    where: 'Any Asian grocery store, often labelled sushi rice or Calrose.',
    keep: 'Airtight container. Cooked rice: fridge for a day or two.',
    sub: 'Japanese sushi rice works the same. Long-grain rice is too dry and loose.',
    essential: true,
  },
  {
    id: 'tteok',
    name: 'Rice cakes',
    korean: '떡',
    romanized: 'ttuhk',
    what: 'Chewy cylinders made from rice flour. The star of tteokbokki.',
    taste: 'Plain on their own. Soak up whatever sauce they cook in.',
    where: 'Fridge or freezer section of Asian grocery stores.',
    keep: 'Fridge or freezer. Soak in warm water if they are hard.',
    sub: 'Potato gnocchi in an emergency. Softer, but they take the sauce well.',
    essential: false,
  },
  {
    id: 'eomuk',
    name: 'Fish cakes',
    korean: '어묵',
    romanized: 'uh-mook',
    what: 'Thin sheets of fried fish paste, sliced into street food and stews.',
    taste: 'Mild, a little sweet and salty.',
    where: 'Freezer section of Asian grocery stores.',
    keep: 'Freezer. Thaw before slicing.',
    sub: 'Leave them out, or add boiled eggs or cabbage for bulk.',
    essential: false,
  },
  {
    id: 'gim',
    name: 'Roasted seaweed',
    korean: '김',
    romanized: 'geem',
    what: 'Thin sheets of seaweed, roasted with oil and salt.',
    taste: 'Crispy, salty, a little nutty.',
    where: 'Snack aisle of many supermarkets, in small packs.',
    keep: 'Sealed and dry, or it goes chewy.',
    sub: 'Plain nori sheets, toasted in a dry pan with a drop of sesame oil and a pinch of salt.',
    essential: false,
  },
  {
    id: 'doenjang',
    name: 'Soybean paste',
    korean: '된장',
    romanized: 'dwen-jang',
    what: 'Fermented soybean paste, the base of many Korean stews.',
    taste: 'Earthy, salty and funky.',
    where: 'Asian grocery stores, in a brown tub.',
    keep: 'Fridge after opening. Lasts for months.',
    sub: 'Miso, which is milder and sweeter.',
    essential: false,
  },
];

export const pantryById = new Map(PANTRY.map((p) => [p.id, p]));
