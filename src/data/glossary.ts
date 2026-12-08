/* Korean food words. `say` is a rough English sound-alike, not formal romanization. */
export interface Term {
  word: string;
  korean: string;
  say: string;
  meaning: string;
  example?: string;
}

export const GLOSSARY: Term[] = [
  { word: 'bap', korean: '밥', say: 'bahp', meaning: 'Cooked rice. Also just means "a meal".', example: 'ganjang-gyeran-bap: soy egg rice' },
  { word: 'banchan', korean: '반찬', say: 'bahn-chahn', meaning: 'The little side dishes served with rice.' },
  { word: 'bokkeum', korean: '볶음', say: 'bok-keum', meaning: 'Stir-fried.', example: 'kimchi-bokkeum-bap: kimchi fried rice' },
  { word: 'budae', korean: '부대', say: 'boo-deh', meaning: 'Army unit. Budae-jjigae was born from US army base food after the Korean War.' },
  { word: 'doenjang', korean: '된장', say: 'dwen-jahng', meaning: 'Fermented soybean paste.' },
  { word: 'ganjang', korean: '간장', say: 'gahn-jahng', meaning: 'Soy sauce.' },
  { word: 'gim', korean: '김', say: 'geem', meaning: 'Roasted seaweed sheets.' },
  { word: 'gochu', korean: '고추', say: 'go-choo', meaning: 'Chili pepper.' },
  { word: 'gochugaru', korean: '고춧가루', say: 'go-choo-gah-roo', meaning: 'Korean chili flakes.' },
  { word: 'gochujang', korean: '고추장', say: 'go-choo-jahng', meaning: 'Red chili paste.' },
  { word: 'gui', korean: '구이', say: 'goo-ee', meaning: 'Grilled.' },
  { word: 'guk', korean: '국', say: 'gook', meaning: 'Soup, usually light and brothy.' },
  { word: 'gyeran', korean: '계란', say: 'gyeh-rahn', meaning: 'Egg.', example: 'gyeran-mari: rolled omelette' },
  { word: 'jeon', korean: '전', say: 'juhn', meaning: 'Savoury pancake or anything pan-fried in batter.' },
  { word: 'jjigae', korean: '찌개', say: 'jjee-geh', meaning: 'Stew, thicker and saltier than guk. The "jj" is a tense, sharp j.' },
  { word: 'jjim', korean: '찜', say: 'jjeem', meaning: 'Steamed or braised.', example: 'gyeran-jjim: steamed egg' },
  { word: 'kimchi', korean: '김치', say: 'geem-chee', meaning: 'Fermented vegetables, usually napa cabbage.' },
  { word: 'mari', korean: '말이', say: 'mah-ree', meaning: 'Rolled.' },
  { word: 'muchim', korean: '무침', say: 'moo-cheem', meaning: 'Seasoned and tossed by hand, like a salad.' },
  { word: 'ramyeon', korean: '라면', say: 'rah-myun', meaning: 'Instant noodles, the Korean kind.' },
  { word: 'tteok', korean: '떡', say: 'ttuhk', meaning: 'Rice cake. The "tt" is a tense, sharp t.', example: 'tteokbokki: spicy stir-fried rice cakes' },
];
