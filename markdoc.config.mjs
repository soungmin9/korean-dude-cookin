// How the story (Markdoc) of each recipe turns into HTML on the site.
// Tag names must match the components in keystatic.config.tsx, which is where the toolbar buttons are defined.
// Text styles and boxes render as plain HTML with a class; their look lives in src/styles/story.css.
import { defineMarkdocConfig, component, nodes } from '@astrojs/markdoc/config';

/** an inline text style, e.g. {% pen %}text{% /pen %} → <span class="md-pen">text</span> */
const textStyle = (cls) => ({ render: 'span', attributes: { class: { type: String, default: cls } } });
/** a box around paragraphs, e.g. {% tip %}…{% /tip %} → <aside class="md-tip">…</aside> */
const box = (tag, cls) => ({ render: tag, attributes: { class: { type: String, default: cls } } });

export default defineMarkdocConfig({
  nodes: {
    // every photo in the story becomes a taped polaroid, resized and compressed by Astro
    image: {
      ...nodes.image,
      render: component('./src/components/md/StoryPhoto.astro'),
    },
  },
  tags: {
    pen: textStyle('md-pen'),
    highlight: textStyle('md-highlight'),
    redpen: textStyle('md-redpen'),
    big: textStyle('md-big'),
    small: textStyle('md-small'),
    // Korean in the story: browser translation leaves it alone (see handover, 2026-12-18)
    ko: { render: 'span', attributes: { class: { type: String, default: 'md-ko' }, lang: { type: String, default: 'ko' }, translate: { type: String, default: 'no' } } },
    tip: box('aside', 'md-box md-tip'),
    warning: box('aside', 'md-box md-warning'),
    photos: box('div', 'md-photos'),
    // a notebook drawing without the polaroid frame, with handwritten notes on it (see story.css)
    // size="small": narrower box for square doodles (they look huge at full width)
    doodle: { render: 'div', attributes: { class: { type: String, default: 'md-doodle' }, size: { type: String, matches: ['full', 'small'] } } },
    note: {
      render: component('./src/components/md/DoodleNote.astro'),
      attributes: {
        x: { type: Number, required: true },
        y: { type: Number, required: true },
        to: { type: String },
        tone: { type: String, default: 'pen', matches: ['pen', 'red'] },
      },
    },
    // interactive somaek glass (src/components/md/SomaekMixer.astro)
    mixer: { render: component('./src/components/md/SomaekMixer.astro'), selfClosing: true },
    // interactive lettuce wrap (src/components/md/SsamGame.astro)
    ssam: { render: component('./src/components/md/SsamGame.astro'), selfClosing: true },
    video: {
      render: component('./src/components/md/Video.astro'),
      selfClosing: true,
      attributes: {
        url: { type: String, required: true },
        caption: { type: String },
      },
    },
  },
});
