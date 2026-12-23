/* Keystatic admin: open http://127.0.0.1:4321/keystatic while `npm run dev` is running.
   It writes the same files the site reads (src/content/recipes/*.mdoc) and saves photos to
   src/assets/recipes/<recipe>/ so Astro can resize and compress them.
   - Labels are in Korean for the writer; everything written into the fields is shown on the (English) site.
   - Field names must match the schema in src/content.config.ts.
   - Story components (toolbar styles and insert blocks) must match markdoc.config.mjs,
     and their look on the site lives in src/styles/story.css. */
import { config, collection, fields } from '@keystatic/core';
import { mark, wrapper, block } from '@keystatic/core/content-components';
import { PANTRY } from './src/data/pantry';
import { TAG_LABEL } from './src/data/tags';

const RESULT_OPTIONS = [
  { label: '💀 망함 (Disaster)', value: 'disaster' },
  { label: '😐 먹을 만함 (Edible)', value: 'edible' },
  { label: '🎉 성공 (Nailed it)', value: 'nailed' },
] as const;

/** Google recipe category (recipeCategory); the value is what Google reads */
const CATEGORY_OPTIONS = [
  { label: '— 없음 —', value: '' },
  { label: '아침 (Breakfast)', value: 'Breakfast' },
  { label: '메인 요리 (Main course)', value: 'Main course' },
  { label: '국·찌개 (Soup)', value: 'Soup' },
  { label: '반찬 (Side dish)', value: 'Side dish' },
  { label: '간식 (Snack)', value: 'Snack' },
  { label: '디저트 (Dessert)', value: 'Dessert' },
  { label: '음료 (Drink)', value: 'Drink' },
];

const PHOTOS = { directory: 'src/assets/recipes', publicPath: '../../assets/recipes/' };
const PLACE_PHOTOS = { directory: 'src/assets/places', publicPath: '../../assets/places/' };
const MEAL_PHOTOS = { directory: 'src/assets/meals', publicPath: '../../assets/meals/' };
const EXPLAINED_PHOTOS = { directory: 'src/assets/explained', publicPath: '../../assets/explained/' };

/** the verdict stamp on a restaurant (same idea as Nailed / Edible / Disaster on recipes) */
const VERDICT_OPTIONS = [
  { label: '— 아직 안 정함 —', value: '' },
  { label: '🟢 줄 서도 됨 (Worth the line)', value: 'worth' },
  { label: '🟡 무난함 (Solid)', value: 'solid' },
  { label: '🔴 한 번이면 됨 (Once is enough)', value: 'once' },
];

const YES_NO = [
  { label: '모름', value: 'unknown' },
  { label: '예', value: 'yes' },
  { label: '아니요', value: 'no' },
];

/** Seoul subway lines; the value picks the line colour on the site */
const LINE_OPTIONS = [
  ['1', '1호선'], ['2', '2호선'], ['3', '3호선'], ['4', '4호선'], ['5', '5호선'], ['6', '6호선'], ['7', '7호선'], ['8', '8호선'], ['9', '9호선'],
  ['airport', '공항철도'], ['gyeongui', '경의중앙선'], ['sinbundang', '신분당선'], ['suin', '수인분당선'], ['', '— 없음 —'],
].map(([value, label]) => ({ value, label }));

const photo = (label: string, description?: string) => fields.image({ label, description, ...PHOTOS });

/** a small text icon for toolbar buttons */
const icon = (s: string) => <span style={{ fontSize: 16, lineHeight: 1 }}>{s}</span>;

/* ---- story editor: toolbar text styles (how they look in the editor; the site look is in story.css) ---- */
const storyComponents = {
  pen: mark({ label: '파란 펜 메모', icon: icon('✏️'), schema: {}, style: { color: '#2447d1', fontFamily: 'Caveat, cursive', fontSize: '1.25em' } }),
  highlight: mark({ label: '형광펜', icon: icon('🖍'), schema: {}, style: { backgroundColor: '#ffe066' } }),
  redpen: mark({ label: '빨간 펜', icon: icon('🔴'), schema: {}, style: { color: '#c2321a', fontWeight: '700' } }),
  big: mark({ label: '크게', icon: icon('🔠'), schema: {}, style: { fontSize: '1.35em', fontWeight: '700' } }),
  small: mark({ label: '작게', icon: icon('🔡'), schema: {}, style: { fontSize: '0.82em', color: '#5d554b' } }),
  ko: mark({ label: '한글 손글씨', icon: icon('🇰🇷'), schema: {}, style: { fontFamily: 'Gaegu, cursive', fontSize: '1.15em', fontWeight: '700' } }),

  /* ---- insert menu: boxes and blocks ---- */
  tip: wrapper({
    label: '팁 상자',
    description: '노란 포스트잇 모양 (사이트에는 "Tip"으로 표시)',
    icon: icon('💡'),
    schema: {},
    ContentView: (props) => (
      <div style={{ background: '#fff0a8', padding: '10px 14px', borderRadius: 6 }}>
        <strong style={{ fontSize: 12, letterSpacing: '0.05em', color: '#8a6a00' }}>TIP</strong>
        {props.children}
      </div>
    ),
  }),
  warning: wrapper({
    label: '경고 상자',
    description: '빨간 테두리 (사이트에는 "Don\'t do this"로 표시)',
    icon: icon('⚠️'),
    schema: {},
    ContentView: (props) => (
      <div style={{ border: '3px solid #e0452a', background: '#fff4f1', padding: '10px 14px', borderRadius: 6 }}>
        <strong style={{ fontSize: 12, letterSpacing: '0.05em', color: '#e0452a' }}>DON'T DO THIS</strong>
        {props.children}
      </div>
    ),
  }),
  photos: wrapper({
    label: '사진 여러 장',
    description: '안에 사진 2~3장을 넣으면 나란히 보여줘요 (전/후 비교 등)',
    icon: icon('🖼'),
    schema: {},
    ContentView: (props) => <div style={{ border: '2px dashed #c9b89a', padding: 10, borderRadius: 8 }}>{props.children}</div>,
  }),
  doodle: wrapper({
    label: '낙서 그림 (손글씨 설명)',
    description: '액자 없는 공책 낙서 그림. 안에 그림 1장과 "손글씨 메모"를 넣어요',
    icon: icon('🖊'),
    schema: {
      size: fields.select({
        label: '크기',
        options: [
          { label: '넓게 (가로로 긴 그림)', value: 'full' },
          { label: '작게 (정사각형 그림)', value: 'small' },
        ],
        defaultValue: 'full',
      }),
    },
    ContentView: (props) => <div style={{ border: '2px dashed #2447d1', padding: 10, borderRadius: 8 }}>{props.children}</div>,
  }),
  note: wrapper({
    label: '손글씨 메모',
    description: '낙서 그림 위에 얹는 손글씨. 위치는 그림의 % (왼쪽 x, 위쪽 y)',
    icon: icon('📝'),
    schema: {
      x: fields.number({ label: '가로 위치 % (0=왼쪽)', validation: { isRequired: true } }),
      y: fields.number({ label: '세로 위치 % (0=위)', validation: { isRequired: true } }),
      to: fields.text({ label: '선이 가리킬 곳 "x,y" (선택)' }),
      tone: fields.select({ label: '펜 색', options: [{ label: '파란 펜', value: 'pen' }, { label: '빨간 펜', value: 'red' }], defaultValue: 'pen' }),
    },
    ContentView: (props) => <div style={{ color: '#2447d1', fontFamily: 'Caveat, cursive', fontSize: '1.2em' }}>{props.children}</div>,
  }),
  mixer: block({
    label: '소맥 제조기 (놀이)',
    description: '버튼을 꾹 눌러 소주·맥주·사이다를 붓고 젓가락으로 탁! 치는 놀이',
    icon: icon('🍺'),
    schema: {},
    ContentView: () => <div style={{ border: '2px dashed #e0452a', padding: 12, borderRadius: 10, textAlign: 'center' }}>🍺 소맥 제조기</div>,
  }),
  ssam: block({
    label: '쌈 싸기 (놀이)',
    description: '재료를 눌러 상추에 올리고 싸면 듀드가 한입에 먹고 반응하는 놀이',
    icon: icon('🥬'),
    schema: {},
    ContentView: () => <div style={{ border: '2px dashed #2f8a4c', padding: 12, borderRadius: 10, textAlign: 'center' }}>🥬 쌈 싸기</div>,
  }),
  video: block({
    label: '유튜브 영상',
    description: '유튜브 영상이나 숏츠',
    icon: icon('🎬'),
    schema: {
      url: fields.url({ label: '유튜브 링크', validation: { isRequired: true } }),
      caption: fields.text({ label: '영상 설명 (선택, 영어)' }),
    },
    ContentView: ({ value }) => (
      <div style={{ background: '#1b1814', color: '#fff', padding: '18px 14px', borderRadius: 10, textAlign: 'center' }}>
        ▶ {value.url || '유튜브 링크를 넣어 주세요'}
        {value.caption ? <div style={{ opacity: 0.7, marginTop: 4 }}>{value.caption}</div> : null}
      </div>
    ),
  }),
};

export default config({
  // on your computer (npm run dev) it saves into the files here; on the live site it signs in
  // with GitHub and saves by committing to the repo (pushing to main redeploys the site)
  storage: import.meta.env.DEV ? { kind: 'local' } : { kind: 'github', repo: 'soungmin9/korean-dude-cookin' },
  ui: {
    brand: { name: "Korean Dude Cookin'" },
  },
  collections: {
    recipes: collection({
      label: '레시피 (도전 기록)',
      slugField: 'title',
      path: 'src/content/recipes/*',
      format: { contentField: 'content' },
      // the story takes the main area like a blog editor; all other fields sit in the side panel
      entryLayout: 'content',
      columns: ['title', 'status', 'publishDate'],
      schema: {
        title: fields.slug({
          name: { label: '요리 이름 (영어)', description: '예: Kimchi Fried Rice. 사이트에 제목으로 보여요.' },
          slug: {
            label: '페이지 주소',
            description: '요리 이름을 쓰면 자동으로 채워져요. koreandudecookin.com/recipes/여기/ 가 돼요. 한 번 올린 뒤에는 바꾸지 마세요.',
          },
        }),
        seoTitle: fields.text({ label: '구글 제목 (영어, 선택)', description: '구글 검색 결과와 브라우저 탭에만 보여요. 60자 이하, 사람들이 검색할 말로. 비우면 자동으로 만들어요.' }),
        content: fields.markdoc({
          label: '본문 (이야기)',
          description: '자유롭게 쓰세요. 글자를 선택하면 스타일(파란 펜, 형광펜, 빨간 펜, 크기, 한글 손글씨)을 바꿀 수 있고, + 버튼으로 사진, 상자, 영상을 넣을 수 있어요. 사진의 "제목"은 사진 아래 손글씨 설명이 돼요.',
          extension: 'mdoc',
          options: {
            heading: [2, 3, 4],
            image: PHOTOS,
            table: false,
            codeBlock: false,
          },
          components: storyComponents,
        }),
        korean: fields.text({ label: '한글 이름', description: '예: 김치볶음밥', validation: { isRequired: true } }),
        romanized: fields.text({ label: '로마자 이름', description: '예: kimchi-bokkeum-bap', validation: { isRequired: true } }),
        description: fields.text({
          label: '짧은 소개 (영어)',
          description: '한두 문장. 구글 검색 결과와 링크 미리보기에 보여요.',
          multiline: true,
          validation: { isRequired: true },
        }),
        quote: fields.text({ label: '카드에 들어갈 한 줄 평 (영어)', description: '예: Finally! Medium heat was the whole secret.', validation: { isRequired: true } }),
        publishDate: fields.date({ label: '올린 날짜', defaultValue: { kind: 'today' }, validation: { isRequired: true } }),
        status: fields.select({ label: '현재 상태', options: [...RESULT_OPTIONS], defaultValue: 'edible' }),
        photo: photo('대표 사진', '요리가 가장 잘 나온 사진. 비워두면 한글 이름 카드가 대신 보여요.'),

        timeMin: fields.integer({ label: '조리 시간 (분)', defaultValue: 15, validation: { isRequired: true, min: 1 } }),
        servings: fields.integer({ label: '몇 인분', defaultValue: 2, validation: { isRequired: true, min: 1 } }),
        costUsd: fields.number({ label: '재료비 (달러, 대략)', defaultValue: 3, validation: { isRequired: true, min: 0.5 } }),
        difficulty: fields.integer({ label: '난이도 (1 쉬움 – 3 어려움)', defaultValue: 1, validation: { isRequired: true, min: 1, max: 3 } }),
        burned: fields.integer({ label: '태운 횟수', defaultValue: 0, validation: { isRequired: true, min: 0 } }),
        tags: fields.multiselect({
          label: '태그',
          options: Object.entries(TAG_LABEL).map(([value, label]) => ({ value, label })),
        }),
        category: fields.select({ label: '요리 분류 (구글용)', description: '구글 레시피 검색에 쓰여요.', options: CATEGORY_OPTIONS, defaultValue: '' }),

        attempts: fields.array(
          fields.object({
            result: fields.select({ label: '결과', options: [...RESULT_OPTIONS], defaultValue: 'disaster' }),
            title: fields.text({ label: '짧은 제목 (영어)', description: '예: Black kimchi', validation: { isRequired: true } }),
            note: fields.text({ label: '무슨 일이 있었나 (영어)', multiline: true, validation: { isRequired: true } }),
            photo: photo('이번 도전 사진 (선택)', '망한 사진 환영! Wall of Shame에 보여요.'),
          }),
          {
            label: '도전 기록 (순서대로)',
            itemLabel: (props) => `${props.fields.result.value} · ${props.fields.title.value || '새 도전'}`,
          },
        ),

        rating: fields.object(
          {
            taste: fields.integer({ label: '맛 (1–5)', defaultValue: 4, validation: { min: 1, max: 5 } }),
            feel: fields.text({ label: '해보니 어땠나 (영어)', description: '예: Easy, once the heat is right. 비워두면 평가가 안 보여요.' }),
            again: fields.text({ label: '또 만들 건가? (영어)', description: '예: Yes, every week' }),
          },
          { label: '솔직 평가' },
        ),

        nutrition: fields.object(
          {
            calories: fields.integer({ label: '칼로리 (1인분, kcal, 추정)', description: '예: 490. 비워두면 안 보여요.' }),
            protein: fields.integer({ label: '단백질 (1인분, g, 추정)', description: '예: 36' }),
          },
          { label: '영양 정보 (추정)', description: '레시피 위 정보 칸과 구글 레시피 카드에 보여요.' },
        ),

        ingredients: fields.array(
          fields.object({
            name: fields.text({ label: '재료 (영어)', validation: { isRequired: true } }),
            us: fields.text({ label: '미국식 양', description: '예: 2 cups, 1½ tbsp', validation: { isRequired: true } }),
            metric: fields.text({ label: '미터법 양', description: '예: 300 g, 15 ml', validation: { isRequired: true } }),
            pantry: fields.select({
              label: '한국 재료 연결 (대체 팁 표시)',
              options: [{ label: '— 없음 —', value: '' }, ...PANTRY.map((p) => ({ label: `${p.korean} (${p.name})`, value: p.id }))],
              defaultValue: '',
            }),
          }),
          {
            label: '재료 (성공한 버전이 생기면 입력)',
            itemLabel: (props) => `${props.fields.us.value} ${props.fields.name.value}`.trim() || '새 재료',
          },
        ),
        steps: fields.array(
          fields.object({
            text: fields.text({ label: '조리 단계 (영어)', multiline: true, validation: { isRequired: true } }),
            timerSec: fields.integer({ label: '타이머 (초, 선택)', description: '예: 3분이면 180. 넣으면 타이머 버튼이 생겨요.' }),
          }),
          {
            label: '조리 단계 (성공한 버전이 생기면 입력)',
            itemLabel: (props) => props.fields.text.value.slice(0, 60) || '새 단계',
          },
        ),
        wentWrong: fields.text({ label: '실수 정리: 독자가 피할 수 있게 (영어)', multiline: true }),
        photoSize: fields.select({
          label: '본문 사진 크기',
          description: '작게: 이 글의 본문 사진만 작게 보여요.',
          options: [{ label: '보통', value: 'normal' }, { label: '작게', value: 'small' }],
          defaultValue: 'normal',
        }),
      },
    }),

    places: collection({
      label: '맛집 (Eat in Korea)',
      slugField: 'title',
      path: 'src/content/places/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title', 'area', 'verdict'],
      schema: {
        title: fields.slug({
          name: { label: '가게 이름 (영어)', description: '예: Sushi Ongi. 사이트에 제목으로 보여요.' },
          slug: { label: '페이지 주소', description: 'koreandudecookin.com/eat/여기/ 가 돼요. 한 번 올린 뒤에는 바꾸지 마세요.' },
        }),
        seoTitle: fields.text({ label: '구글 제목 (영어, 선택)', description: '구글 검색 결과와 브라우저 탭에만 보여요. 60자 이하, 사람들이 검색할 말로. 비우면 자동으로 만들어요.' }),
        content: fields.markdoc({
          label: '본문 (방문 이야기, 선택)',
          description: '먹어 본 이야기를 자유롭게 (영어). 비워둬도 돼요.',
          extension: 'mdoc',
          options: { heading: [2, 3], image: PLACE_PHOTOS, table: false, codeBlock: false },
          components: storyComponents,
        }),
        draft: fields.checkbox({
          label: '아직 숨기기 (초안)',
          description: '체크하면 사이트에 안 보여요. 한 줄 평과 평가를 다 쓴 뒤에 체크를 풀어 주세요.',
          defaultValue: true,
        }),
        korean: fields.text({ label: '한글 가게 이름', description: '예: 스시온기', validation: { isRequired: true } }),
        emoji: fields.text({ label: '지도 핀 이모지', description: '예: 🍣 🍲 🍜 🥩', defaultValue: '🍽️' }),
        cuisine: fields.text({ label: '음식 종류 (영어)', description: '예: Sushi, Kimchi stew, Korean BBQ', validation: { isRequired: true } }),
        area: fields.text({ label: '동네 (영어)', description: '예: Ewha / Sinchon, Hongdae, Myeongdong', validation: { isRequired: true } }),
        city: fields.text({ label: '도시 (영어)', defaultValue: 'Seoul', validation: { isRequired: true } }),
        verdict: fields.select({ label: '내 평가', options: VERDICT_OPTIONS, defaultValue: '' }),
        quote: fields.text({ label: '한 줄 평 (영어)', description: '카드와 페이지 위에 손글씨로 보여요. 예: The uni alone was worth the trip.' }),
        description: fields.text({
          label: '짧은 소개 (영어)',
          description: '한두 문장. 구글 검색 결과와 링크 미리보기에 보여요.',
          multiline: true,
          validation: { isRequired: true },
        }),
        visited: fields.date({ label: '간 날짜 (대략)' }),
        checked: fields.date({ label: '가격·시간 확인한 날짜', defaultValue: { kind: 'today' }, validation: { isRequired: true } }),
        photo: fields.image({ label: '대표 사진', description: '가장 맛있어 보이는 음식 사진', ...PLACE_PHOTOS }),
        gallery: fields.array(
          fields.object({
            photo: fields.image({ label: '사진', ...PLACE_PHOTOS, validation: { isRequired: true } }),
            caption: fields.text({ label: '사진 설명 (영어, 선택)', description: '예: The storefront. Look for the white sign.' }),
            top: fields.checkbox({ label: '맨 위에 올리기', description: '대표 사진 옆에 겹쳐 보여요. 최대 2장(대표 사진까지 3장), 주로 음식 사진. 나머지는 아래 More photos로 가요.' }),
          }),
          { label: '사진 더 (간판, 메뉴판, 가게 안 등)', itemLabel: (p) => p.fields.caption.value || '사진' },
        ),

        address: fields.text({ label: '주소 (한글)', description: '예: 서울 마포구 신촌로 160 101호', validation: { isRequired: true } }),
        lat: fields.number({ label: '위도', description: '지도 위치. 모르면 비워두고 Claude에게 주소로 찾아 달라고 하세요.', validation: { isRequired: true } }),
        lng: fields.number({ label: '경도', validation: { isRequired: true } }),
        naverUrl: fields.url({ label: '네이버 지도 링크 (선택)', description: '비워두면 가게 이름으로 검색하는 링크가 걸려요.' }),
        station: fields.object(
          {
            line: fields.select({ label: '노선', options: LINE_OPTIONS, defaultValue: '' }),
            line2: fields.select({ label: '갈아타는 다른 노선 (있으면)', description: '예: 이수역은 4호선과 7호선', options: LINE_OPTIONS, defaultValue: '' }),
            name: fields.text({ label: '역 이름 (영어)', description: "예: Ewha Womans Univ." }),
            korean: fields.text({ label: '역 이름 (한글)', description: '예: 이대역' }),
            exit: fields.text({ label: '출구 번호', description: '예: 6' }),
            walkMin: fields.integer({ label: '걸어서 몇 분' }),
          },
          { label: '가까운 지하철역' },
        ),
        hours: fields.text({ label: '영업시간 (영어)', description: '예: Daily 11:20–22:00 · break 15:00–16:40' }),
        priceRange: fields.text({ label: '가격대 (영어)', description: '예: ₩16,000–32,000 a set' }),
        facts: fields.object(
          {
            card: fields.select({ label: '카드 결제', options: YES_NO, defaultValue: 'unknown' }),
            kiosk: fields.select({ label: '키오스크 주문', options: YES_NO, defaultValue: 'unknown' }),
            englishMenu: fields.select({ label: '영어 메뉴', options: YES_NO, defaultValue: 'unknown' }),
            solo: fields.select({ label: '혼밥 편함', options: YES_NO, defaultValue: 'unknown' }),
            reservation: fields.select({ label: '예약 가능', options: YES_NO, defaultValue: 'unknown' }),
          },
          { label: '알아 둘 것' },
        ),
        menu: fields.array(
          fields.object({
            name: fields.text({ label: '메뉴 이름 (영어)', validation: { isRequired: true } }),
            korean: fields.text({ label: '메뉴 이름 (한글)', description: '점원에게 보여 줄 수 있게' }),
            price: fields.integer({ label: '가격 (원)', validation: { isRequired: true } }),
            note: fields.text({ label: '설명 (영어, 선택)', description: '예: 10 pieces + mini udon' }),
            tag: fields.select({
              label: '꼬리표',
              options: [
                { label: '— 없음 —', value: '' },
                { label: '가성비 (Cheapest way in)', value: 'budget' },
                { label: '인기 (Most ordered)', value: 'popular' },
                { label: '내가 먹은 것 (What I had)', value: 'mine' },
                { label: '제대로 (Go big)', value: 'splurge' },
              ],
              defaultValue: '',
            }),
          }),
          { label: '추천 메뉴 (3~5개)', itemLabel: (p) => `${p.fields.name.value || '새 메뉴'} · ₩${p.fields.price.value ?? ''}` },
        ),
        tips: fields.array(fields.text({ label: '팁 (영어)' }), { label: '외국인 팁', itemLabel: (p) => p.value || '새 팁' }),
        recipes: fields.multiRelationship({ label: '관련 레시피', description: '집에서 만들어 볼 수 있는 레시피를 연결해요.', collection: 'recipes' }),
      },
    }),

    meals: collection({
      label: '엄마 밥상 (Mom\'s Table)',
      slugField: 'title',
      path: 'src/content/meals/*',
      format: { contentField: 'content' },
      entryLayout: 'form',
      columns: ['title', 'date'],
      schema: {
        title: fields.slug({
          name: { label: '제목 (영어)', description: '예: Bean sprout soup night. 사이트에 제목으로 보여요.' },
          slug: { label: '페이지 주소', description: '예: 2026-12-14-dinner → koreandudecookin.com/moms-table/2026-12-14-dinner/' },
        }),
        content: fields.markdoc({
          label: '본문 (선택)',
          description: '하고 싶은 이야기가 있으면 (영어). 비워둬도 돼요.',
          extension: 'mdoc',
          options: { heading: [2, 3], image: MEAL_PHOTOS, table: false, codeBlock: false },
          components: storyComponents,
        }),
        draft: fields.checkbox({ label: '아직 숨기기 (초안)', defaultValue: false }),
        date: fields.date({ label: '날짜', defaultValue: { kind: 'today' }, validation: { isRequired: true } }),
        meal: fields.select({
          label: '끼니',
          options: [
            { label: '아침', value: 'breakfast' },
            { label: '점심', value: 'lunch' },
            { label: '저녁', value: 'dinner' },
          ],
          defaultValue: 'dinner',
        }),
        description: fields.text({ label: '짧은 소개 (영어)', description: '구글 검색 결과와 링크 미리보기에 보여요.', multiline: true, validation: { isRequired: true } }),
        note: fields.text({ label: '내 한마디 (영어, 선택)', description: '사진 옆에 손글씨로 보여요.' }),
        photos: fields.array(
          fields.object({
            photo: fields.image({ label: '사진', ...MEAL_PHOTOS, validation: { isRequired: true } }),
            alt: fields.text({ label: '사진 설명 (영어)', description: '눈이 안 보이는 사람과 구글을 위한 설명', validation: { isRequired: true } }),
          }),
          { label: '밥상 사진 (1~2장)', itemLabel: (p) => p.fields.alt.value || '사진' },
        ),
        dishes: fields.array(
          fields.object({
            name: fields.text({ label: '음식 이름 (영어)', description: '예: Soybean sprout soup', validation: { isRequired: true } }),
            korean: fields.text({ label: '음식 이름 (한글)', validation: { isRequired: true } }),
            romanized: fields.text({ label: '로마자', description: '예: kongnamul-guk', validation: { isRequired: true } }),
            say: fields.text({ label: '읽는 법 (선택)', description: '예: kong-nah-mool-gook' }),
            kind: fields.select({
              label: '종류',
              options: [
                { label: '밥', value: 'rice' },
                { label: '국·찌개', value: 'soup' },
                { label: '김치', value: 'kimchi' },
                { label: '반찬', value: 'side' },
                { label: '메인', value: 'main' },
                { label: '기타', value: 'other' },
              ],
              defaultValue: 'side',
            }),
            about: fields.text({ label: '어떤 음식인지 (영어)', description: '일반적인 설명. 엄마가 실제로 넣은 재료를 지어내지 않기.', multiline: true, validation: { isRequired: true } }),
            mom: fields.text({ label: '엄마 버전 한 줄 (영어, 선택)', description: '내가 아는 엄마만의 특징이 있을 때만', multiline: true }),
            spicy: fields.integer({ label: '매운 정도 (0~3)', defaultValue: 0 }),
            tastes: fields.array(fields.text({ label: '맛 (영어)' }), { label: '맛 꼬리표', description: '예: Savory, Sweet, Crunchy', itemLabel: (p) => p.value || '맛' }),
            onPhoto: fields.integer({ label: '몇 번째 사진에 있는지', defaultValue: 1 }),
            x: fields.number({ label: '점 위치: 왼쪽에서 % (0~100)', validation: { isRequired: true } }),
            y: fields.number({ label: '점 위치: 위에서 % (0~100)', validation: { isRequired: true } }),
            pantry: fields.select({
              label: 'Pantry 101 연결 (선택)',
              options: [{ label: '— 없음 —', value: '' }, ...PANTRY.map((p) => ({ label: `${p.korean} (${p.name})`, value: p.id }))],
              defaultValue: '',
            }),
            recipe: fields.relationship({ label: '내 레시피 연결 (선택)', collection: 'recipes' }),
          }),
          { label: '음식 (사진 위 번호 순서)', itemLabel: (p) => `${p.fields.korean.value || '새 음식'} · ${p.fields.name.value}` },
        ),
      },
    }),
    explained: collection({
      label: '음식 이야기 (Korean Food, Explained)',
      slugField: 'title',
      path: 'src/content/explained/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title', 'date'],
      schema: {
        title: fields.slug({
          name: { label: '질문 (영어)', description: '제목이 곧 질문이에요. 예: Are side dishes (banchan) free in Korea?' },
          slug: { label: '페이지 주소', description: '자동으로 채워져요. 한 번 올린 뒤에는 바꾸지 마세요.' },
        }),
        seoTitle: fields.text({ label: '구글 제목 (영어, 선택)', description: '구글 검색 결과와 브라우저 탭에만 보여요. 60자 이하, 사람들이 검색할 말로. 비우면 자동으로 만들어요.' }),
        content: fields.markdoc({
          label: '본문 (영어)',
          description: '짧게, 3~5분 분량. 내 경험을 넣으면 좋아요. + 버튼으로 사진, 팁 상자를 넣을 수 있어요.',
          extension: 'mdoc',
          options: { heading: [2, 3], image: EXPLAINED_PHOTOS, table: false, codeBlock: false },
          components: storyComponents,
        }),
        draft: fields.checkbox({ label: '아직 숨기기 (초안)', description: '체크하면 실제 사이트에 안 보여요.', defaultValue: true }),
        category: fields.select({
          label: '분류',
          options: [
            { label: '식당에서 (Eating out)', value: 'eating-out' },
            { label: '집밥 (Home cooking)', value: 'home' },
            { label: '술·음료 (Drinks)', value: 'drinks' },
            { label: '재료 (Ingredients)', value: 'ingredients' },
            { label: '음식 문화 (Food culture)', value: 'culture' },
          ],
          defaultValue: 'eating-out',
        }),
        emoji: fields.text({ label: '이모지 (지금은 안 보임)', description: '카드와 스티커에는 분류별 그림이 자동으로 들어가요. 비워 둬도 돼요.' }),
        shortAnswer: fields.text({
          label: '짧은 답 (영어, 1~2문장)',
          description: '글 맨 위 큰 상자와 목록 카드에 보여요. 구글이 답으로 보여주기 좋은 문장.',
          multiline: true,
          validation: { isRequired: true },
        }),
        description: fields.text({ label: '검색용 소개 (영어)', description: '110~155자. 구글 결과와 링크 미리보기에 보여요.', multiline: true, validation: { isRequired: true } }),
        date: fields.date({ label: '올린 날짜', defaultValue: { kind: 'today' }, validation: { isRequired: true } }),
        updated: fields.date({ label: '고친 날짜 (선택)' }),
        icon: fields.image({ label: '동그란 그림 (선택)', description: '목록 카드와 글 맨 위 동그란 스티커 그림. 비우면 분류 그림이 들어가요.', ...EXPLAINED_PHOTOS }),
        photo: fields.image({ label: '대표 사진 (선택)', ...EXPLAINED_PHOTOS }),
        photoAlt: fields.text({ label: '사진 설명 (영어, 선택)' }),
        phrases: fields.array(
          fields.object({
            korean: fields.text({ label: '한국어', validation: { isRequired: true } }),
            romanized: fields.text({ label: '읽는 법', description: '예: ban-chan jom deo ju-se-yo', validation: { isRequired: true } }),
            english: fields.text({ label: '뜻 (영어)', validation: { isRequired: true } }),
          }),
          { label: '이렇게 말해 보세요 (선택)', description: '식당에서 바로 쓸 수 있는 한국어 한 마디', itemLabel: (p) => p.fields.korean.value || '새 표현' },
        ),
        recipes: fields.multiRelationship({ label: '관련 내 레시피 (선택)', collection: 'recipes' }),
        places: fields.multiRelationship({ label: '관련 맛집 (선택)', collection: 'places' }),
        pantry: fields.multiselect({
          label: '관련 Pantry 101 재료 (선택)',
          options: PANTRY.map((p) => ({ label: `${p.korean} (${p.name})`, value: p.id })),
        }),
      },
    }),
  },
});
