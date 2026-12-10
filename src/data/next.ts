/* "What should I try next?"
   VOTE_FORM_URL: paste the link of a free form (Tally, Google Forms…) once you make one.
   While it is empty, the page shows the candidates and says voting opens soon.
   votes: update these by hand from the form results. Bars only show once any vote is > 0. */
export const VOTE_FORM_URL = '';

export interface Candidate {
  id: string;
  title: string;
  korean: string;
  romanized: string;
  fear: string;
  scare: 1 | 2 | 3;
  votes: number;
}

export const CANDIDATES: Candidate[] = [
  { id: 'japchae', title: 'Glass Noodles', korean: '잡채', romanized: 'japchae', fear: 'Seven ingredients, each cooked separately. I own one pan.', scare: 3, votes: 0 },
  { id: 'kimchi-jjigae', title: 'Kimchi Stew', korean: '김치찌개', romanized: 'kimchi-jjigae', fear: 'Every Korean mom has her own version. Mine will be judged.', scare: 2, votes: 0 },
  { id: 'kimbap', title: 'Seaweed Rice Rolls', korean: '김밥', romanized: 'kimbap', fear: 'Rolling rice in seaweed tight enough to slice. My hands are not ready.', scare: 3, votes: 0 },
  { id: 'bibimbap', title: 'Mixed Rice Bowl', korean: '비빔밥', romanized: 'bibimbap', fear: 'Looks easy. That is exactly what I said about potato chips.', scare: 1, votes: 0 },
  { id: 'pajeon', title: 'Scallion Pancake', korean: '파전', romanized: 'pajeon', fear: 'The flip. Half of it will end up on the stove.', scare: 2, votes: 0 },
  { id: 'bulgogi', title: 'Marinated Beef', korean: '불고기', romanized: 'bulgogi', fear: 'Expensive meat plus my burn record. Scary math.', scare: 2, votes: 0 },
  { id: 'budae-jjigae', title: 'Army Stew', korean: '부대찌개', romanized: 'budae-jjigae', fear: 'Spam, sausage, kimchi and ramyeon in one pot. Very easy to make it way too salty.', scare: 1, votes: 0 },
];
