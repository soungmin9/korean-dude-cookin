/* Story text ⇄ editor document.
   The conversion follows Keystatic's own markdoc field (@keystatic/core, proseMirrorToMarkdoc /
   markdocToProseMirror and serializeFromEditorState) so a story saved here is written the same
   way Keystatic writes it, and Keystatic can open it again. */
import * as MarkdocNS from '@markdoc/markdoc';
import { schema, STYLE_MARKS, WRAPPERS } from './schema.js';

const Markdoc = MarkdocNS.default && MarkdocNS.default.parse ? MarkdocNS.default : MarkdocNS;
const { Ast, parse, format } = Markdoc;

/** where story photos live, as Keystatic writes it: ../../assets/recipes/<slug>/ */
export const srcPrefix = (slug) => `../../assets/recipes/${slug}/`;

/* ------------------------------------------------------------------ */
/* editor → Markdoc                                                    */
/* ------------------------------------------------------------------ */

const M = schema.marks;
const N = schema.nodes;
const expels = (t) => t === M.bold || t === M.italic || t === M.strikethrough;
const mixable = (t) => t === M.bold || t === M.italic || t === M.strikethrough || t === M.link;

// based on prosemirror-markdown's to_markdown, as used by Keystatic
function textblockChildren(fragment, createTextNode, createLeafNode, createWrapperNode) {
  const content = [];
  let depth = 0;
  const active = [];
  let trailing = '';
  function current() {
    let cur = content;
    for (let i = 0; i < depth; i++) cur = cur[cur.length - 1].children;
    return cur;
  }
  const process = (node, offset, index) => {
    let marks = node ? node.marks : [];
    let leading = trailing;
    trailing = '';
    if (node && node.isText && marks.some((m) => expels(m.type) && !m.isInSet(active))) {
      const [, lead, rest] = /^(\s*)(.*)$/m.exec(node.text);
      if (lead) {
        leading += lead;
        node = rest ? node.withText(rest) : null;
        if (!node) marks = active;
      }
    }
    if (
      node &&
      node.isText &&
      marks.some((m) => expels(m.type) && (index == fragment.childCount - 1 || !m.isInSet(fragment.child(index + 1).marks)))
    ) {
      const [, rest, trail] = /^(.*?)(\s*)$/m.exec(node.text);
      if (trail) {
        trailing = trail;
        node = rest ? node.withText(rest) : null;
        if (!node) marks = active;
      }
    }
    outer: for (const [i, mark] of marks.entries()) {
      if (!mixable(mark.type)) continue;
      for (const [j, other] of active.entries()) {
        if (!mixable(other.type)) break;
        if (mark.eq(other)) {
          if (i > j) marks = marks.slice(0, j).concat(mark).concat(marks.slice(j, i)).concat(marks.slice(i + 1, marks.length));
          else if (j > i) marks = marks.slice(0, i).concat(marks.slice(i + 1, j)).concat(mark).concat(marks.slice(j, marks.length));
          continue outer;
        }
      }
    }
    let keep = 0;
    while (keep < Math.min(active.length, marks.length) && marks[keep].eq(active[keep])) ++keep;
    while (keep < active.length) {
      active.pop();
      depth--;
    }
    if (leading) current().push(createTextNode(leading));
    if (node) {
      while (active.length < marks.length) {
        const add = marks[active.length];
        active.push(add);
        const wrapper = createWrapperNode(add);
        if (wrapper) {
          current().push(wrapper);
          depth++;
        }
      }
      const leaf = createLeafNode(node);
      if (leaf) current().push(leaf);
    }
  };
  fragment.forEach(process);
  process(null, 0, fragment.childCount);
  return content;
}

function inlineToMarkdoc(fragment, slug) {
  return [
    new Ast.Node(
      'inline',
      {},
      textblockChildren(
        fragment,
        (content) => new Ast.Node('text', { content }),
        (node) => {
          if (node.type === N.hard_break) return new Ast.Node('hardbreak');
          if (node.type === N.image) {
            const src = node.attrs.filename ? encodeURI(`${srcPrefix(slug)}${node.attrs.filename}`) : node.attrs.src;
            return new Ast.Node('image', { src, alt: node.attrs.alt, title: node.attrs.title });
          }
          if (node.text !== undefined) return new Ast.Node('text', { content: node.text });
        },
        (mark) => {
          if (STYLE_MARKS[mark.type.name]) {
            const tag = new Ast.Node('tag', {}, [], mark.type.name);
            tag.inline = true;
            return tag;
          }
          if (mark.type === M.bold) return new Ast.Node('strong', {}, []);
          if (mark.type === M.italic) return new Ast.Node('em', {}, []);
          if (mark.type === M.strikethrough) return new Ast.Node('s', {}, []);
          if (mark.type === M.link) return new Ast.Node('link', { href: mark.attrs.href, title: mark.attrs.title });
        },
      ),
    ),
  ];
}

function toMarkdoc(node, slug) {
  const blocks = (fragment) => {
    const out = [];
    fragment.forEach((child) => out.push(toMarkdoc(child, slug)));
    return out;
  };
  const inline = (fragment) => inlineToMarkdoc(fragment, slug);
  const t = node.type;
  if (t === N.doc) return new Ast.Node('document', {}, blocks(node.content));
  if (t === N.paragraph) return new Ast.Node('paragraph', {}, inline(node.content));
  if (t === N.blockquote) return new Ast.Node('blockquote', {}, blocks(node.content));
  if (t === N.divider) return new Ast.Node('hr');
  if (t === N.heading) return new Ast.Node('heading', { level: node.attrs.level }, inline(node.content));
  if (t === N.list_item) {
    let c = blocks(node.content);
    if (c.length === 1 && c[0].type === 'paragraph') c = c[0].children;
    else if (c.length === 2 && c[0].type === 'paragraph' && c[0].children.length === 1 && c[1].type === 'list')
      c = [c[0].children[0], c[1]];
    return new Ast.Node('item', {}, c);
  }
  if (t === N.ordered_list) return new Ast.Node('list', { ordered: true, start: node.attrs.start }, blocks(node.content));
  if (t === N.unordered_list) return new Ast.Node('list', { ordered: false }, blocks(node.content));
  if (WRAPPERS[t.name]) return new Ast.Node('tag', {}, blocks(node.content), t.name);
  if (t === N.video) {
    // Keystatic drops empty fields: an empty caption is left out
    const attrs = {};
    if (node.attrs.url) attrs.url = node.attrs.url;
    if (node.attrs.caption) attrs.caption = node.attrs.caption;
    return new Ast.Node('tag', attrs, [], 'video');
  }
  return new Ast.Node('paragraph', {}, inline(node.content));
}

/** the editor document as Markdoc text, exactly like Keystatic's serializeFromEditorState */
export function docToMarkdoc(doc, slug) {
  return format(parse(format(toMarkdoc(doc, slug))));
}

/** photos the story uses: [{ filename, upload }] (web links are left out) */
export function storyImages(doc) {
  const out = [];
  doc.descendants((node) => {
    if (node.type === N.image && node.attrs.filename) out.push({ filename: node.attrs.filename, upload: node.attrs.upload });
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Markdoc → editor                                                    */
/* ------------------------------------------------------------------ */

/**
 * @param {string} text  the story (everything after the front matter)
 * @param {string} slug
 * @param {(filename: string) => string} previewUrl  where the editor can load a saved photo
 */
export function markdocToDoc(text, slug, previewUrl) {
  const ast = parse(text);
  const errors = [];
  let marks = [];
  const prefix = srcPrefix(slug);

  const withMark = (mark, fn) => {
    const old = marks;
    marks = mark.addToSet(marks);
    try {
      return fn();
    } finally {
      marks = old;
    }
  };
  const children = (nodes, parentType) => {
    const out = [];
    for (const n of nodes) {
      const pm = convert(n, parentType);
      if (pm) Array.isArray(pm) ? out.push(...pm) : out.push(pm);
    }
    return out;
  };
  const fill = (mdNode, type, attrs) => {
    const node = type.createAndFill(attrs, children(mdNode.children, type));
    if (!node) errors.push(`${mdNode.lines?.[0] ?? '?'}번째 줄: ${mdNode.type} 안의 내용을 읽을 수 없어요`);
    return node;
  };
  const listItem = (mdNode) => {
    const kids = [];
    for (const n of mdNode.children) {
      const pm = convert(n, N.paragraph);
      if (!pm) continue;
      if (!Array.isArray(pm)) {
        kids.push(pm.isInline ? N.paragraph.createAndFill({}, pm) : pm);
        continue;
      }
      if (n.type === 'inline') {
        kids.push(N.paragraph.createAndFill({}, pm));
        continue;
      }
      kids.push(...pm);
    }
    return N.list_item.createAndFill({}, kids);
  };

  function convert(node, parentType) {
    if (node.errors?.length) {
      for (const e of node.errors) errors.push(`${node.lines?.[0] ?? '?'}번째 줄: ${e.message}`);
      return null;
    }
    switch (node.type) {
      case 'inline':
        return children(node.children, parentType);
      case 'em':
        return withMark(M.italic.create(), () => children(node.children, parentType));
      case 's':
        return withMark(M.strikethrough.create(), () => children(node.children, parentType));
      case 'strong':
        return withMark(M.bold.create(), () => children(node.children, parentType));
      case 'link':
        return withMark(M.link.create({ href: node.attributes.href, title: node.attributes.title || '' }), () =>
          children(node.children, parentType),
        );
      case 'code':
        return schema.text(node.attributes.content, marks);
      case 'softbreak':
        return schema.text('\n');
      case 'hardbreak':
        return N.hard_break.create();
      case 'blockquote':
        return fill(node, N.blockquote, {});
      case 'heading': {
        const level = Math.min(4, Math.max(2, node.attributes.level));
        return fill(node, N.heading, { level });
      }
      case 'paragraph':
        return fill(node, N.paragraph, {});
      case 'comment':
        return [];
      case 'document':
        return fill(node, N.doc, {});
      case 'hr':
        return N.divider.create();
      case 'text':
        return node.attributes.content ? schema.text(node.attributes.content, marks) : [];
      case 'item':
        return listItem(node);
      case 'list':
        return node.attributes.ordered
          ? fill(node, N.ordered_list, node.attributes.start !== undefined ? { start: node.attributes.start } : {})
          : fill(node, N.unordered_list, {});
      case 'image': {
        const src = node.attributes.src || '';
        const full = decodeURIComponent(src);
        if (full.startsWith(prefix)) {
          const filename = full.slice(prefix.length);
          return N.image.create({ src: previewUrl(filename), filename, alt: node.attributes.alt || '', title: node.attributes.title || '' });
        }
        return N.image.create({ src, filename: null, alt: node.attributes.alt || '', title: node.attributes.title || '' });
      }
      case 'tag': {
        const tag = node.tag;
        if (STYLE_MARKS[tag]) return withMark(M[tag].create(), () => children(node.children, parentType));
        if (WRAPPERS[tag]) return fill(node, N[tag], {});
        if (tag === 'video') return N.video.create({ url: node.attributes.url || '', caption: node.attributes.caption || '' });
        errors.push(`${node.lines?.[0] ?? '?'}번째 줄: 모르는 블록 {% ${tag} %}`);
        return children(node.children, parentType);
      }
      default:
        errors.push(`${node.lines?.[0] ?? '?'}번째 줄: 지원하지 않는 형식 (${node.type})`);
        return null;
    }
  }

  const doc = convert(ast, undefined);
  if (errors.length) throw new Error(errors.join('\n'));
  return doc;
}
