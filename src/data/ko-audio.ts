/* Recorded Korean voice for the "Listen" buttons (owner's pick, 2026-12-22): ElevenLabs, voice
   "Jiyun - Warm Korean Narrator" (8VhJU5k7djO6qvH8aqTO), model eleven_v4, on his own account.
   Files live in public/audio/ko/. The key is the exact Korean text on the page:
     Explained phrase: the phrase's `korean`
     place taxi card:  "<place korean>|<address>" (so a changed address falls back to the browser voice)
   A phrase with no file here still works: the button falls back to the browser's own voice.
   New phrase? Make the clip with the same voice, save it here, add one line. */
const FILES: Record<string, string> = {
  '반찬 좀 더 주세요': 'banchan-more',
  '이거 좀 더 주세요': 'this-more',
  '여기요!': 'yeogiyo',
  '참이슬 하나, 카스 하나 주세요': 'chamisul-cass',
  '소맥 말아 줄게': 'somaek-mal',
  '짠!': 'jjan',
  '삼겹살 2인분 주세요': 'samgyeopsal-2',
  '불판 좀 갈아 주세요': 'bulpan-change',
  '된장찌개 나와요?': 'doenjang-comes',
  '볶음밥 2개 주세요': 'bokkeumbap-2',
  '이거 많이 매워요?': 'very-spicy',
  '덜 매운맛으로 주세요': 'less-spicy',
  '안 맵게 해 주세요': 'not-spicy',
  '새해 복 많이 받으세요': 'happy-new-year',
  '떡국 먹었어요?': 'had-tteokguk',
  '잘 먹겠습니다': 'jal-meokget',
  '잘 먹었습니다': 'jal-meogeot',
  '찰리중식포차|서울 동작구 동작대로27다길 20 2층': 'place-charlie-jungsik-pocha',
  '초밥지음|경기 고양시 덕양구 은빛로 53 105호': 'place-chobap-jieum',
  '낙성곱창|서울 동작구 동작대로19길 60': 'place-nakseong-gopchang',
  '스시온기|서울 마포구 신촌로 160 101호': 'place-sushi-ongi',
  '수프링|서울 서초구 방배천로4안길 24 1층': 'place-soupring',
  '차이루|서울 동작구 동작대로27길 23': 'place-chairu',
  '온량|서울 송파구 백제고분로43길 4 1층': 'place-onryang',
  // Pantry 101: each ingredient's Korean name
  '고추장': 'pantry-gochujang',
  '고춧가루': 'pantry-gochugaru',
  '간장': 'pantry-ganjang',
  '김치': 'pantry-kimchi',
  '참기름': 'pantry-sesame-oil',
  '쌀': 'pantry-rice',
  '떡': 'pantry-tteok',
  '어묵': 'pantry-eomuk',
  '김': 'pantry-gim',
  '된장': 'pantry-doenjang',
  '두부': 'pantry-dubu',
  '대파': 'pantry-daepa',
  '당면': 'pantry-dangmyeon',
  '부추': 'pantry-buchu',
  '맛소금': 'pantry-matsogeum',
  '멜젓': 'pantry-meljeot',
};

export const koAudio = (key: string): string | undefined =>
  FILES[key] ? `/audio/ko/${FILES[key]}.mp3` : undefined;
