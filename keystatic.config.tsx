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
      },
    }),
  },
});
