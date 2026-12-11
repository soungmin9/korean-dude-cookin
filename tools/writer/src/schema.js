/* The story editor's document model.
   It holds exactly what the Keystatic story field allows (see site/keystatic.config.tsx):
   headings 2–4, bold, italic, strike, links, lists, quotes, dividers, images,
   the six preset text styles and the four insert blocks. Nothing else can be typed in. */
import { Schema } from 'prosemirror-model';

/** preset text styles: name → [Korean label, icon, CSS class used on the site] */
export const STYLE_MARKS = {
  pen: ['파란 펜 메모', '✏️', 'md-pen'],
  highlight: ['형광펜', '🖍', 'md-highlight'],
  redpen: ['빨간 펜', '🔴', 'md-redpen'],
  big: ['크게', '🔠', 'md-big'],
  small: ['작게', '🔡', 'md-small'],
  ko: ['한글 손글씨', '🇰🇷', 'md-ko'],
};

/** boxes that wrap paragraphs: name → [Korean label, icon, CSS class] */
export const WRAPPERS = {
  tip: ['팁 상자', '💡', 'md-box md-tip'],
  warning: ['경고 상자', '⚠️', 'md-box md-warning'],
  photos: ['사진 여러 장', '🖼', 'md-photos'],
};

const styleMarkSpecs = Object.fromEntries(
  Object.entries(STYLE_MARKS).map(([name, [, , cls]]) => [
    name,
    {
      parseDOM: [{ tag: `span.${cls}` }],
      toDOM: () => ['span', { class: cls }, 0],
    },
  ]),
);

const wrapperSpecs = Object.fromEntries(
  Object.entries(WRAPPERS).map(([name, [, , cls]]) => [
    name,
    {
      group: 'block',
      content: name === 'photos' ? 'paragraph+' : 'block+',
      defining: true,
      parseDOM: [{ tag: `${name === 'photos' ? 'div' : 'aside'}.${cls.split(' ').pop()}` }],
      toDOM: () => [name === 'photos' ? 'div' : 'aside', { class: cls, 'data-kind': name }, 0],
    },
  ]),
);

export const schema = new Schema({
  nodes: {
    doc: { content: 'block+' },
    paragraph: {
      group: 'block',
      content: 'inline*',
      parseDOM: [{ tag: 'p' }],
      toDOM: () => ['p', 0],
    },
    heading: {
      group: 'block',
      content: 'inline*',
      defining: true,
      attrs: { level: { default: 2 } },
      parseDOM: [2, 3, 4].map((level) => ({ tag: `h${level}`, attrs: { level } })),
      toDOM: (node) => [`h${node.attrs.level}`, 0],
    },
    blockquote: {
      group: 'block',
      content: 'block+',
      defining: true,
      parseDOM: [{ tag: 'blockquote' }],
      toDOM: () => ['blockquote', 0],
    },
    divider: {
      group: 'block',
      parseDOM: [{ tag: 'hr' }],
      toDOM: () => ['hr'],
    },
    ordered_list: {
      group: 'block',
      content: 'list_item+',
      attrs: { start: { default: 1 } },
      parseDOM: [{ tag: 'ol', getAttrs: (dom) => ({ start: dom.hasAttribute('start') ? +dom.getAttribute('start') : 1 }) }],
      toDOM: (node) => (node.attrs.start === 1 ? ['ol', 0] : ['ol', { start: node.attrs.start }, 0]),
    },
    unordered_list: {
      group: 'block',
      content: 'list_item+',
      parseDOM: [{ tag: 'ul' }],
      toDOM: () => ['ul', 0],
    },
    list_item: {
      content: 'paragraph block*',
      defining: true,
      parseDOM: [{ tag: 'li' }],
      toDOM: () => ['li', 0],
    },
    ...wrapperSpecs,
    video: {
      group: 'block',
      atom: true,
      attrs: { url: { default: '' }, caption: { default: '' } },
      toDOM: (node) => ['div', { class: 'ed-video' }, `▶ ${node.attrs.url}`],
    },
    text: { group: 'inline' },
    image: {
      inline: true,
      group: 'inline',
      draggable: true,
      // filename: name inside src/assets/recipes/<slug>/ (null for a web link)
      // src: what the editor shows; upload: id of a photo picked but not saved yet
      attrs: { src: {}, filename: { default: null }, alt: { default: '' }, title: { default: '' }, upload: { default: null } },
      toDOM: (node) => ['img', { src: node.attrs.src, alt: node.attrs.alt, title: node.attrs.title }],
    },
    hard_break: {
      inline: true,
      group: 'inline',
      selectable: false,
      parseDOM: [{ tag: 'br' }],
      toDOM: () => ['br'],
    },
  },
  marks: {
    link: {
      attrs: { href: {}, title: { default: '' } },
      inclusive: false,
      parseDOM: [{ tag: 'a[href]', getAttrs: (dom) => ({ href: dom.getAttribute('href'), title: dom.getAttribute('title') || '' }) }],
      toDOM: (mark) => ['a', { href: mark.attrs.href, title: mark.attrs.title || null }, 0],
    },
    bold: {
      parseDOM: [{ tag: 'strong' }, { tag: 'b' }],
      toDOM: () => ['strong', 0],
    },
    italic: {
      parseDOM: [{ tag: 'em' }, { tag: 'i' }],
      toDOM: () => ['em', 0],
    },
    strikethrough: {
      parseDOM: [{ tag: 's' }, { tag: 'del' }],
      toDOM: () => ['s', 0],
    },
    ...styleMarkSpecs,
  },
});
