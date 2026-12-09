/* Keystatic admin: open http://127.0.0.1:4321/keystatic while `npm run dev` is running.
   It writes the same files the site reads (src/content/recipes/*.mdoc) and saves photos to
   src/assets/recipes/<recipe>/ so Astro can resize and compress them.
   - Field names must match the schema in src/content.config.ts.
   - Story components (toolbar styles and insert blocks) must match markdoc.config.mjs,
     and their look on the site lives in src/styles/story.css. */
import { config, collection, fields } from '@keystatic/core';
import { mark, wrapper, block } from '@keystatic/core/content-components';
import { PANTRY } from './src/data/pantry';
import { TAG_LABEL } from './src/data/tags';

const RESULT_OPTIONS = [
  { label: '💀 Disaster', value: 'disaster' },
  { label: '😐 Edible', value: 'edible' },
  { label: '🎉 Nailed it', value: 'nailed' },
] as const;

const PHOTOS = { directory: 'src/assets/recipes', publicPath: '../../assets/recipes/' };

const photo = (label: string, description?: string) => fields.image({ label, description, ...PHOTOS });

/** a small text icon for toolbar buttons */
const icon = (s: string) => <span style={{ fontSize: 16, lineHeight: 1 }}>{s}</span>;

/* ---- story editor: toolbar text styles (how they look in the editor; the site look is in story.css) ---- */
const storyComponents = {
  pen: mark({ label: 'Blue pen note', icon: icon('✏️'), schema: {}, style: { color: '#2447d1', fontFamily: 'Caveat, cursive', fontSize: '1.25em' } }),
  highlight: mark({ label: 'Highlighter', icon: icon('🖍'), schema: {}, style: { backgroundColor: '#ffe066' } }),
  redpen: mark({ label: 'Red pen', icon: icon('🔴'), schema: {}, style: { color: '#c2321a', fontWeight: '700' } }),
  big: mark({ label: 'Bigger', icon: icon('🔠'), schema: {}, style: { fontSize: '1.35em', fontWeight: '700' } }),
  small: mark({ label: 'Smaller', icon: icon('🔡'), schema: {}, style: { fontSize: '0.82em', color: '#5d554b' } }),
  ko: mark({ label: 'Korean handwriting', icon: icon('🇰🇷'), schema: {}, style: { fontFamily: 'Gaegu, cursive', fontSize: '1.15em', fontWeight: '700' } }),

  /* ---- insert menu: boxes and blocks ---- */
  tip: wrapper({
    label: 'Tip box',
    description: 'A yellow sticky note',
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
    label: 'Warning box',
    description: '"Don\'t do this" with a red border',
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
    label: 'Photo row',
    description: 'Put 2–3 photos inside to show them side by side (before / after)',
    icon: icon('🖼'),
    schema: {},
    ContentView: (props) => <div style={{ border: '2px dashed #c9b89a', padding: 10, borderRadius: 8 }}>{props.children}</div>,
  }),
  video: block({
    label: 'YouTube video',
    description: 'A YouTube video or Short',
    icon: icon('🎬'),
    schema: {
      url: fields.url({ label: 'YouTube link', validation: { isRequired: true } }),
      caption: fields.text({ label: 'Caption (optional)' }),
    },
    ContentView: ({ value }) => (
      <div style={{ background: '#1b1814', color: '#fff', padding: '18px 14px', borderRadius: 10, textAlign: 'center' }}>
        ▶ {value.url || 'Add a YouTube link'}
        {value.caption ? <div style={{ opacity: 0.7, marginTop: 4 }}>{value.caption}</div> : null}
      </div>
    ),
  }),
};

export default config({
  storage: { kind: 'local' },
  ui: {
    brand: { name: "Korean Dude Cookin'" },
  },
  collections: {
    recipes: collection({
      label: 'Recipes (attempt logs)',
      slugField: 'title',
      path: 'src/content/recipes/*',
      format: { contentField: 'content' },
      // the story takes the main area like a blog editor; all other fields sit in the side panel
      entryLayout: 'content',
      columns: ['title', 'status', 'publishDate'],
      schema: {
        title: fields.slug({
          name: { label: 'Dish name (English)', description: 'e.g. Kimchi Fried Rice' },
          slug: { label: 'Web address', description: 'Becomes koreandudecookin.com/recipes/<this>/. Set it once and leave it.' },
        }),
        content: fields.markdoc({
          label: 'Story',
          description: 'Write freely. Select text for styles (pen, highlighter, red pen, size, Korean); use + or / to insert photos, boxes, videos and dividers.',
          extension: 'mdoc',
          options: {
            heading: [2, 3, 4],
            image: PHOTOS,
            table: false,
            codeBlock: false,
          },
          components: storyComponents,
        }),
        korean: fields.text({ label: 'Korean name', description: 'e.g. 김치볶음밥', validation: { isRequired: true } }),
        romanized: fields.text({ label: 'Romanized name', description: 'e.g. kimchi-bokkeum-bap', validation: { isRequired: true } }),
        description: fields.text({
          label: 'Short description',
          description: 'One or two sentences. Shown in Google results and link previews.',
          multiline: true,
          validation: { isRequired: true },
        }),
        quote: fields.text({ label: 'One-line verdict on the card', description: 'e.g. Finally! Medium heat was the whole secret.', validation: { isRequired: true } }),
        publishDate: fields.date({ label: 'Publish date', defaultValue: { kind: 'today' }, validation: { isRequired: true } }),
        status: fields.select({ label: 'Where it stands now', options: [...RESULT_OPTIONS], defaultValue: 'edible' }),
        photo: photo('Main photo', 'The best photo of the dish. Leave empty to show the Korean-name card.'),

        timeMin: fields.integer({ label: 'Cook time (minutes)', defaultValue: 15, validation: { isRequired: true, min: 1 } }),
        servings: fields.integer({ label: 'Servings', defaultValue: 2, validation: { isRequired: true, min: 1 } }),
        costUsd: fields.number({ label: 'Total cost (USD, about)', defaultValue: 3, validation: { isRequired: true, min: 0.5 } }),
        difficulty: fields.integer({ label: 'Difficulty (1 easy – 3 hard)', defaultValue: 1, validation: { isRequired: true, min: 1, max: 3 } }),
        burned: fields.integer({ label: 'Times I burned it', defaultValue: 0, validation: { isRequired: true, min: 0 } }),
        tags: fields.multiselect({
          label: 'Tags',
          options: Object.entries(TAG_LABEL).map(([value, label]) => ({ value, label })),
        }),

        attempts: fields.array(
          fields.object({
            result: fields.select({ label: 'Result', options: [...RESULT_OPTIONS], defaultValue: 'disaster' }),
            title: fields.text({ label: 'Short title', description: 'e.g. Black kimchi', validation: { isRequired: true } }),
            note: fields.text({ label: 'What happened', multiline: true, validation: { isRequired: true } }),
            photo: photo('Photo of this attempt (optional)', 'Fail photos welcome. They show up on the Wall of Shame.'),
          }),
          {
            label: 'Attempts (in order)',
            itemLabel: (props) => `${props.fields.result.value} · ${props.fields.title.value || 'new attempt'}`,
          },
        ),

        rating: fields.object(
          {
            taste: fields.integer({ label: 'Taste (1–5)', defaultValue: 4, validation: { min: 1, max: 5 } }),
            feel: fields.text({ label: 'How it felt', description: 'e.g. Easy, once the heat is right. Leave empty to hide the rating.' }),
            again: fields.text({ label: 'Make it again?', description: 'e.g. Yes, every week' }),
          },
          { label: "Dude's honest rating" },
        ),

        ingredients: fields.array(
          fields.object({
            name: fields.text({ label: 'Ingredient', validation: { isRequired: true } }),
            us: fields.text({ label: 'US amount', description: 'e.g. 2 cups, 1½ tbsp', validation: { isRequired: true } }),
            metric: fields.text({ label: 'Metric amount', description: 'e.g. 300 g, 15 ml', validation: { isRequired: true } }),
            pantry: fields.select({
              label: 'Pantry item (adds a swap tip)',
              options: [{ label: '— none —', value: '' }, ...PANTRY.map((p) => ({ label: `${p.name} (${p.korean})`, value: p.id }))],
              defaultValue: '',
            }),
          }),
          {
            label: 'Ingredients (only once a version worked)',
            itemLabel: (props) => `${props.fields.us.value} ${props.fields.name.value}`.trim() || 'new ingredient',
          },
        ),
        steps: fields.array(
          fields.object({
            text: fields.text({ label: 'Step', multiline: true, validation: { isRequired: true } }),
            timerSec: fields.integer({ label: 'Timer in seconds (optional)', description: 'e.g. 180 for 3 minutes. Adds a timer button.' }),
          }),
          {
            label: 'Steps (only once a version worked)',
            itemLabel: (props) => props.fields.text.value.slice(0, 60) || 'new step',
          },
        ),
        wentWrong: fields.text({ label: 'What went wrong, so readers can skip it', multiline: true }),
      },
    }),
  },
});
