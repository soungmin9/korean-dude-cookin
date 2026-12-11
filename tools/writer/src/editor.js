/* The story editor: a blog-style text area with ONLY the site's preset styles and blocks. */
import { EditorState, Plugin, NodeSelection, TextSelection } from 'prosemirror-state';
import { EditorView, Decoration, DecorationSet } from 'prosemirror-view';
import { history, undo, redo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { baseKeymap, toggleMark, setBlockType, wrapIn, lift, chainCommands, exitCode } from 'prosemirror-commands';
import { wrapInList, splitListItem, liftListItem, sinkListItem } from 'prosemirror-schema-list';
import { inputRules, wrappingInputRule, textblockTypeInputRule } from 'prosemirror-inputrules';
import { dropCursor } from 'prosemirror-dropcursor';
import { gapCursor } from 'prosemirror-gapcursor';
import { schema, STYLE_MARKS, WRAPPERS } from './schema.js';
import { ask, confirmBox, toast } from './ui.js';

const N = schema.nodes;
const M = schema.marks;

/* ---------------- photo and video blocks as they look in the editor ---------------- */
class PhotoView {
  constructor(node, view, getPos, opts) {
    this.node = node;
    this.view = view;
    this.getPos = getPos;
    this.opts = opts;
    this.dom = document.createElement('span');
    this.dom.className = 'ed-photo';
    this.dom.contentEditable = 'false';
    this.img = document.createElement('img');
    this.cap = document.createElement('span');
    this.hint = document.createElement('span');
    this.hint.className = 'edit-hint';
    this.hint.textContent = '✏️ 클릭해서 설명 쓰기';
    this.dom.append(this.img, this.cap, this.hint);
    this.dom.addEventListener('click', (e) => {
      e.preventDefault();
      this.edit();
    });
    this.render();
  }
  render() {
    this.img.src = this.node.attrs.src;
    this.img.alt = this.node.attrs.alt;
    const t = this.node.attrs.title;
    this.cap.className = t ? 'cap' : 'cap empty';
    this.cap.textContent = t || '(사진 아래 손글씨 설명 없음)';
  }
  async edit() {
    const r = await ask({
      title: '사진 설명',
      fields: [
        { name: 'title', label: '사진 아래 손글씨 설명 (영어, 선택)', value: this.node.attrs.title, placeholder: 'e.g. Attempt #1. Yes, that is smoke.' },
        { name: 'alt', label: '사진 내용 설명 (영어, 선택)', desc: '사진이 안 보이는 사람과 구글 검색을 위한 설명이에요.', value: this.node.attrs.alt, placeholder: 'e.g. Burned kimchi fried rice in a black pan' },
      ],
      okText: '확인',
      extraButton: { text: '🗑 사진 빼기', danger: true },
    });
    if (!r) return;
    const pos = this.getPos();
    if (pos === undefined) return;
    const tr = this.view.state.tr;
    if (r.extra) tr.delete(pos, pos + this.node.nodeSize);
    else tr.setNodeMarkup(pos, undefined, { ...this.node.attrs, title: r.title.trim(), alt: r.alt.trim() });
    this.view.dispatch(tr);
    this.view.focus();
  }
  update(node) {
    if (node.type !== this.node.type) return false;
    this.node = node;
    this.render();
    return true;
  }
  selectNode() {
    this.dom.classList.add('ProseMirror-selectednode');
  }
  deselectNode() {
    this.dom.classList.remove('ProseMirror-selectednode');
  }
  stopEvent(e) {
    return e.type === 'click';
  }
  ignoreMutation() {
    return true;
  }
}

class VideoView {
  constructor(node, view, getPos) {
    this.node = node;
    this.view = view;
    this.getPos = getPos;
    this.dom = document.createElement('div');
    this.dom.className = 'ed-video';
    this.dom.contentEditable = 'false';
    this.dom.addEventListener('click', (e) => {
      e.preventDefault();
      this.edit();
    });
    this.render();
  }
  render() {
    const { url, caption } = this.node.attrs;
    this.dom.innerHTML = '';
    const head = document.createElement('div');
    head.textContent = '▶ 유튜브 영상 (클릭해서 고치기)';
    head.style.cssText = 'font-weight:700;margin-bottom:6px';
    const u = document.createElement('div');
    u.className = 'u';
    u.textContent = url || '유튜브 링크를 넣어 주세요';
    this.dom.append(head, u);
    if (caption) {
      const c = document.createElement('div');
      c.className = 'c';
      c.textContent = caption;
      this.dom.append(c);
    }
  }
  async edit() {
    const r = await videoDialog(this.node.attrs, true);
    if (!r) return;
    const pos = this.getPos();
    const tr = this.view.state.tr;
    if (r.extra) tr.delete(pos, pos + this.node.nodeSize);
    else tr.setNodeMarkup(pos, undefined, { url: r.url, caption: r.caption });
    this.view.dispatch(tr);
    this.view.focus();
  }
  update(node) {
    if (node.type !== this.node.type) return false;
    this.node = node;
    this.render();
    return true;
  }
  selectNode() {
    this.dom.classList.add('ProseMirror-selectednode');
  }
  deselectNode() {
    this.dom.classList.remove('ProseMirror-selectednode');
  }
  stopEvent(e) {
    return e.type === 'click';
  }
  ignoreMutation() {
    return true;
  }
}

async function videoDialog(attrs, editing) {
  for (;;) {
    const r = await ask({
      title: '유튜브 영상',
      fields: [
        { name: 'url', label: '유튜브 링크', value: attrs.url, placeholder: 'https://www.youtube.com/watch?v=… 또는 https://youtube.com/shorts/…', required: true },
        { name: 'caption', label: '영상 설명 (선택, 영어)', value: attrs.caption, placeholder: 'e.g. Watch the kimchi go black in 2 minutes' },
      ],
      okText: editing ? '확인' : '넣기',
      extraButton: editing ? { text: '🗑 영상 빼기', danger: true } : null,
    });
    if (!r || r.extra) return r;
    const url = r.url.trim();
    try {
      const u = new URL(url);
      if (!/^https?:$/.test(u.protocol)) throw 0;
    } catch {
      toast('링크가 올바르지 않아요. https:// 로 시작하는 주소를 넣어 주세요.', 'bad');
      attrs = { url, caption: r.caption };
      continue;
    }
    if (!/(^|\.)youtube\.com$|^youtu\.be$/.test(new URL(url).hostname)) toast('유튜브 링크가 아니면 사이트에는 링크로만 보여요.', 'bad');
    return { url, caption: r.caption.trim() };
  }
}

/* ---------------- helpers ---------------- */
/** insert a block after the cursor's paragraph, or in place of an empty paragraph */
function insertBlock(state, dispatch, node) {
  const { $from } = state.selection;
  const tr = state.tr;
  const para = $from.parent;
  if (para.type === N.paragraph && para.content.size === 0 && $from.depth > 0) {
    const d = $from.depth;
    const parent = $from.node(d - 1);
    const idx = $from.index(d - 1);
    if (parent.canReplaceWith(idx, idx + 1, node.type)) {
      tr.replaceWith($from.before(d), $from.after(d), node);
      placeAfter(tr, $from.before(d) + node.nodeSize);
      dispatch(tr.scrollIntoView());
      return true;
    }
  }
  for (let d = $from.depth; d >= 1; d--) {
    const parent = $from.node(d - 1);
    const idx = $from.indexAfter(d - 1);
    if (parent.canReplaceWith(idx, idx, node.type)) {
      const pos = $from.after(d);
      tr.insert(pos, node);
      placeAfter(tr, pos + node.nodeSize);
      dispatch(tr.scrollIntoView());
      return true;
    }
  }
  return false;
}
/** put the cursor in the paragraph after pos, adding one if the block was the last thing */
function placeAfter(tr, pos) {
  const $pos = tr.doc.resolve(pos);
  const after = $pos.nodeAfter;
  if (!after || after.type !== N.paragraph) {
    const parent = $pos.parent;
    const idx = $pos.index();
    if (parent.canReplaceWith(idx, idx, N.paragraph)) tr.insert(pos, N.paragraph.create());
  }
  try {
    tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(pos + 1, tr.doc.content.size))));
  } catch {
    /* keep selection */
  }
}

const markActive = (state, type) => {
  const { from, $from, to, empty } = state.selection;
  if (empty) return !!type.isInSet(state.storedMarks || $from.marks());
  return state.doc.rangeHasMark(from, to, type);
};
const inNode = (state, type) => {
  const { $from } = state.selection;
  for (let d = $from.depth; d > 0; d--) if ($from.node(d).type === type) return d;
  return 0;
};
/** wrap the selection in a box, or take it out if it is already in one */
function toggleWrapper(type) {
  return (state, dispatch) => {
    const d = inNode(state, type);
    if (d) {
      if (!dispatch) return true;
      const { $from } = state.selection;
      const start = $from.before(d);
      const node = $from.node(d);
      dispatch(state.tr.replaceWith(start, start + node.nodeSize, node.content).scrollIntoView());
      return true;
    }
    if (wrapIn(type)(state, dispatch)) return true;
    return insertBlock(state, dispatch, type.create(null, N.paragraph.create()));
  };
}
function toggleList(type) {
  return (state, dispatch) => {
    const d = inNode(state, N.list_item);
    if (d && state.selection.$from.node(d - 1).type === type) return liftListItem(N.list_item)(state, dispatch);
    return wrapInList(type)(state, dispatch);
  };
}
const clearStyles = (state, dispatch) => {
  const { from, to, empty } = state.selection;
  if (empty) {
    if (dispatch) dispatch(state.tr.setStoredMarks([]));
    return true;
  }
  if (dispatch) dispatch(state.tr.removeMark(from, to));
  return true;
};

function placeholder(text) {
  return new Plugin({
    props: {
      decorations(state) {
        const doc = state.doc;
        if (doc.childCount === 1 && doc.firstChild.type === N.paragraph && doc.firstChild.content.size === 0)
          return DecorationSet.create(doc, [Decoration.node(0, doc.firstChild.nodeSize, { class: 'is-empty', 'data-placeholder': text })]);
        return null;
      },
    },
  });
}

/* ---------------- the editor ---------------- */
/**
 * @param {HTMLElement} mount
 * @param {{ doc, onChange: () => void, uploadImage: (file: File) => Promise<{id, url}>, nameFor: (file: File, doc) => string }} opts
 */
export function createEditor(mount, opts) {
  const toolbar = document.createElement('div');
  toolbar.className = 'toolbar';
  const area = document.createElement('div');
  mount.append(toolbar, area);

  async function photosFromFiles(files) {
    const images = [];
    const taken = new Set();
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const up = await opts.uploadImage(file);
        const filename = opts.nameFor(file, view.state.doc, taken);
        taken.add(filename);
        images.push(N.image.create({ src: up.url, filename, upload: up.id, alt: '', title: '' }));
      } catch (e) {
        toast(String(e.message || e), 'bad');
      }
    }
    return images;
  }
  function pickFiles(multiple) {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/jpeg,image/png,image/webp,image/gif,image/avif';
      input.multiple = multiple;
      input.onchange = () => resolve([...input.files]);
      input.click();
    });
  }
  async function insertPhotos(files) {
    const images = await photosFromFiles(files);
    if (!images.length) return;
    // each photo gets its own paragraph (inside a photo row this adds it to the row)
    for (const img of images) insertBlock(view.state, view.dispatch, N.paragraph.create(null, img));
    view.focus();
  }

  const actions = {
    photo: async () => insertPhotos(await pickFiles(false)),
    photos: async () => {
      const files = await pickFiles(true);
      if (!files.length) return;
      if (files.length < 2 || files.length > 3) toast('사진 여러 장은 2~3장일 때 가장 예뻐요.', 'bad');
      const images = await photosFromFiles(files);
      if (!images.length) return;
      insertBlock(view.state, view.dispatch, N.photos.create(null, images.map((img) => N.paragraph.create(null, img))));
      view.focus();
    },
    tip: () => run(toggleWrapper(N.tip)),
    warning: () => run(toggleWrapper(N.warning)),
    video: async () => {
      const r = await keepCursor(() => videoDialog({ url: '', caption: '' }, false));
      if (!r) return;
      insertBlock(view.state, view.dispatch, N.video.create(r));
      view.focus();
    },
    divider: () => run((s, d) => insertBlock(s, d, N.divider.create())),
    link: async () => {
      const s = view.state;
      if (markActive(s, M.link)) {
        const { from, to, $from, empty } = s.selection;
        if (empty) {
          // remove the whole link around the cursor
          let start = $from.start(), end = $from.end();
          s.doc.nodesBetween(start, end, (n, pos) => {
            if (n.isText && M.link.isInSet(n.marks) && pos <= from && pos + n.nodeSize >= from) {
              start = pos;
              end = pos + n.nodeSize;
            }
          });
          view.dispatch(s.tr.removeMark(start, end, M.link));
        } else view.dispatch(s.tr.removeMark(from, to, M.link));
        return view.focus();
      }
      if (s.selection.empty) return toast('먼저 링크를 걸 글자를 선택하세요.', 'bad');
      const r = await keepCursor(() => ask({ title: '링크 걸기', fields: [{ name: 'href', label: '주소', placeholder: 'https://…', required: true }], okText: '링크 걸기' }));
      if (!r) return;
      view.dispatch(view.state.tr.addMark(view.state.selection.from, view.state.selection.to, M.link.create({ href: r.href.trim(), title: '' })));
      view.focus();
    },
  };

  /** open a dialog, then put the cursor back where it was (closing a dialog can move it) */
  async function keepCursor(open) {
    const mark = view.state.selection.getBookmark();
    const r = await open();
    view.focus();
    view.dispatch(view.state.tr.setSelection(mark.resolve(view.state.doc)));
    return r;
  }

  function run(cmd) {
    cmd(view.state, view.dispatch, view);
    view.focus();
  }

  /* toolbar buttons */
  const buttons = [];
  const btn = (label, title, cmd, isOn, cls = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `tb ${cls}`;
    b.innerHTML = label;
    b.title = title;
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => (typeof cmd === 'function' && cmd.length >= 1 ? run(cmd) : cmd()));
    toolbar.append(b);
    if (isOn) buttons.push([b, isOn]);
    return b;
  };
  const sep = () => toolbar.append(Object.assign(document.createElement('span'), { className: 'sep' }));

  const block = document.createElement('select');
  block.className = 'tb-select';
  block.title = '문단 종류';
  block.innerHTML = '<option value="p">본문</option><option value="2">큰 제목</option><option value="3">중간 제목</option><option value="4">작은 제목</option>';
  block.addEventListener('change', () => {
    const v = block.value;
    run(v === 'p' ? setBlockType(N.paragraph) : setBlockType(N.heading, { level: +v }));
  });
  toolbar.append(block);
  sep();
  btn('<b>B</b>', '굵게 (Ctrl+B)', toggleMark(M.bold), (s) => markActive(s, M.bold));
  btn('<i>I</i>', '기울임 (Ctrl+I)', toggleMark(M.italic), (s) => markActive(s, M.italic));
  btn('<s>S</s>', '취소선', toggleMark(M.strikethrough), (s) => markActive(s, M.strikethrough));
  sep();
  for (const [name, [label, icon]] of Object.entries(STYLE_MARKS))
    btn(`${icon}<span class="lbl">${label}</span>`, label, toggleMark(M[name]), (s) => markActive(s, M[name]));
  btn('🧽<span class="lbl">스타일 지우기</span>', '선택한 글자의 스타일을 모두 지워요', clearStyles);
  sep();
  btn('•', '점 목록', toggleList(N.unordered_list), (s) => {
    const d = inNode(s, N.list_item);
    return d && s.selection.$from.node(d - 1).type === N.unordered_list;
  });
  btn('1.', '번호 목록', toggleList(N.ordered_list), (s) => {
    const d = inNode(s, N.list_item);
    return d && s.selection.$from.node(d - 1).type === N.ordered_list;
  });
  btn('❝', '인용', (s, d) => (inNode(s, N.blockquote) ? lift(s, d) : wrapIn(N.blockquote)(s, d)), (s) => !!inNode(s, N.blockquote));
  btn('🔗', '링크 (글자를 선택하고 누르세요)', actions.link, (s) => markActive(s, M.link));
  sep();

  // + insert menu
  const menuWrap = document.createElement('div');
  menuWrap.className = 'insert-menu';
  const menuBtn = document.createElement('button');
  menuBtn.type = 'button';
  menuBtn.className = 'tb';
  menuBtn.style.cssText = 'background:var(--red);color:#fff;font-weight:700';
  menuBtn.textContent = '＋ 넣기';
  menuBtn.addEventListener('mousedown', (e) => e.preventDefault());
  menuBtn.addEventListener('click', () => menuWrap.classList.toggle('open'));
  const menu = document.createElement('div');
  menu.className = 'menu';
  const items = [
    ['photo', '📷 사진', '사진 한 장. 아래에 손글씨 설명을 달 수 있어요'],
    ['photos', `${WRAPPERS.photos[1]} ${WRAPPERS.photos[0]}`, '사진 2~3장을 나란히 (전/후 비교 등)'],
    ['tip', `${WRAPPERS.tip[1]} ${WRAPPERS.tip[0]}`, '노란 포스트잇 (사이트에는 "Tip")'],
    ['warning', `${WRAPPERS.warning[1]} ${WRAPPERS.warning[0]}`, '빨간 테두리 (사이트에는 "Don\'t do this")'],
    ['video', '🎬 유튜브 영상', '유튜브 영상이나 숏츠'],
    ['divider', '〰️ 구분선', '찢어진 종이 모양 줄'],
  ];
  for (const [key, label, desc] of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `${label}<small>${desc}</small>`;
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => {
      menuWrap.classList.remove('open');
      actions[key]();
    });
    menu.append(b);
  }
  document.addEventListener('click', (e) => !menuWrap.contains(e.target) && menuWrap.classList.remove('open'));
  menuWrap.append(menuBtn, menu);
  toolbar.append(menuWrap);
  sep();
  btn('↶', '되돌리기 (Ctrl+Z)', undo);
  btn('↷', '다시 하기 (Ctrl+Y)', redo);

  function updateToolbar(state) {
    for (const [b, isOn] of buttons) b.classList.toggle('on', !!isOn(state));
    const p = state.selection.$from.parent;
    block.value = p.type === N.heading ? String(p.attrs.level) : 'p';
  }

  /* keyboard and markdown-like shortcuts */
  const rules = inputRules({
    rules: [
      wrappingInputRule(/^\s*([-+*])\s$/, N.unordered_list),
      wrappingInputRule(/^(\d+)\.\s$/, N.ordered_list, (m) => ({ start: +m[1] }), (m, node) => node.childCount + node.attrs.start === +m[1]),
      wrappingInputRule(/^\s*>\s$/, N.blockquote),
      textblockTypeInputRule(/^(#{2,4})\s$/, N.heading, (m) => ({ level: m[1].length })),
    ],
  });
  const keys = keymap({
    'Mod-z': undo,
    'Mod-y': redo,
    'Shift-Mod-z': redo,
    'Mod-b': toggleMark(M.bold),
    'Mod-i': toggleMark(M.italic),
    'Shift-Enter': chainCommands(exitCode, (state, dispatch) => {
      if (dispatch) dispatch(state.tr.replaceSelectionWith(N.hard_break.create()).scrollIntoView());
      return true;
    }),
    Enter: splitListItem(N.list_item),
    Tab: sinkListItem(N.list_item),
    'Shift-Tab': liftListItem(N.list_item),
  });

  const view = new EditorView(area, {
    state: EditorState.create({
      doc: opts.doc,
      plugins: [rules, keys, keymap(baseKeymap), history(), dropCursor(), gapCursor(), placeholder('여기에 이야기를 쓰세요. 글자를 선택하면 위에서 스타일을 고를 수 있어요.')],
    }),
    attributes: { class: 'story', spellcheck: 'true', lang: 'en' },
    nodeViews: {
      image: (node, view, getPos) => new PhotoView(node, view, getPos, opts),
      video: (node, view, getPos) => new VideoView(node, view, getPos),
    },
    handlePaste(view, event) {
      const files = [...(event.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'));
      if (!files.length) return false;
      insertPhotos(files);
      return true;
    },
    handleDrop(view, event) {
      const files = [...(event.dataTransfer?.files || [])].filter((f) => f.type.startsWith('image/'));
      if (!files.length) return false;
      event.preventDefault();
      const pos = view.posAtCoords({ left: event.clientX, top: event.clientY });
      if (pos) view.dispatch(view.state.tr.setSelection(TextSelection.near(view.state.doc.resolve(pos.pos))));
      insertPhotos(files);
      return true;
    },
    dispatchTransaction(tr) {
      const state = view.state.apply(tr);
      view.updateState(state);
      updateToolbar(state);
      if (tr.docChanged) opts.onChange();
    },
  });
  updateToolbar(view.state);
  return view;
}

export { NodeSelection, confirmBox };
