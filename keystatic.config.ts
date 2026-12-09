/* Keystatic admin: open http://127.0.0.1:4321/keystatic while `npm run dev` is running.
   It writes the same Markdown files the site reads (src/content/recipes/*.md),
   and saves photos to src/assets/recipes/<recipe>/ so Astro can resize and compress them.
   Field names here must match the schema in src/content.config.ts. */
import { config, collection, fields } from '@keystatic/core';
import { PANTRY } from './src/data/pantry';
import { TAG_LABEL } from './src/data/tags';

const RESULT_OPTIONS = [
  { label: '💀 Disaster', value: 'disaster' },
  { label: '😐 Edible', value: 'edible' },
  { label: '🎉 Nailed it', value: 'nailed' },
] as const;

const photo = (label: string, description?: string) =>
  fields.image({
    label,
    description,
    directory: 'src/assets/recipes',
    publicPath: '../../assets/recipes/',
  });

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
      entryLayout: 'form',
      columns: ['title', 'status', 'publishDate'],
      schema: {
        title: fields.slug({
          name: { label: 'Dish name (English)', description: 'e.g. Kimchi Fried Rice' },
          slug: { label: 'Web address', description: 'Becomes koreandudecookin.com/recipes/<this>/. Set it once and leave it.' },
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

        content: fields.markdoc({
          label: 'Story',
          description: 'The story of this attempt. Short paragraphs are best.',
          extension: 'md',
          options: { image: false, table: false },
        }),
      },
    }),
  },
});
