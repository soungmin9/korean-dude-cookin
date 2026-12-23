/* Recipe writer app: the recipe list, and the editor with the story on the left and every
   other field on the right — the same fields, labels and defaults as site/keystatic.config.tsx. */
import { schema } from './schema.js';
import { createEditor } from './editor.js';
import { markdocToDoc, docToMarkdoc, storyImages, srcPrefix } from './convert.js';
import { ask, confirmBox, toast, esc } from './ui.js';

const app = document.getElementById('app');
const topActions = document.getElementById('top-actions');

const RESULT_OPTIONS = [
  { label: '💀 망함 (Disaster)', value: 'disaster' },
  { label: '😐 먹을 만함 (Edible)', value: 'edible' },
  { label: '🎉 성공 (Nailed it)', value: 'nailed' },
];
const RESULT_LABEL = Object.fromEntries(RESULT_OPTIONS.map((o) => [o.value, o.label]));

let META = { tags: [], pantry: [], siteDev: 'http://127.0.0.1:4321' };
let current = null; // the recipe being edited
let dirty = false;

/* ---------------- server calls ---------------- */
async function api(path, options = {}) {
  const r = await fetch(path, options);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || `오류 (${r.status})`);
  return data;
}
async function uploadImage(file) {
  const r = await fetch(`/api/upload?name=${encodeURIComponent(file.name || 'photo.png')}`, { method: 'POST', body: file });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || '사진을 올리지 못했어요');
  return data;
}

/* ---------------- helpers ---------------- */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** page address from the English name, like Keystatic's slug field */
export function slugify(s) {
  return String(s || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const str = (v) => (v === null || v === undefined ? '' : String(v));
const num = (v) => (typeof v === 'number' ? v : null);

/** file name for a new story photo inside the recipe's photo folder */
function nameFor(file, doc, taken) {
  const m = /^(.*?)(?:\.([a-z0-9]+))?$/i.exec(file.name || 'photo.png');
  let ext = (m[2] || file.type.split('/')[1] || 'jpg').toLowerCase();
  let base = m[1]
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!base || base === 'photo' || base === 'attempts') base = 'story-photo';
  const used = new Set([...storyImages(doc).map((i) => i.filename), ...taken]);
  let name = `${base}.${ext}`;
  for (let i = 2; used.has(name); i++) name = `${base}-${i}.${ext}`;
  return name;
}

function setDirty(v) {
  dirty = v;
  const s = document.querySelector('.save-state');
  if (s) s.textContent = v ? '● 저장 안 됨' : current?.isNew ? '' : '✓ 저장됨';
}
window.addEventListener('beforeunload', (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = '';
  }
});

/* ---------------- routing ---------------- */
let lastHash = location.hash;
window.addEventListener('hashchange', async () => {
  if (dirty && !confirm('저장하지 않은 내용이 있어요. 그래도 나갈까요?')) {
    history.replaceState(null, '', lastHash || '#/');
    return;
  }
  route();
});
async function route() {
  lastHash = location.hash;
  setDirty(false);
  current = null;
  const h = location.hash.replace(/^#/, '') || '/';
  try {
    if (h === '/new') return showEditor(null);
    const m = h.match(/^\/edit\/([a-z0-9-]+)$/);
    if (m) return showEditor(m[1]);
    return showList();
  } catch (e) {
    app.innerHTML = `<div class="list-wrap"><div class="error-box"><b>열 수 없어요</b><pre style="white-space:pre-wrap">${esc(e.message)}</pre></div><a class="btn" href="#/">← 목록으로</a></div>`;
  }
}

/* ---------------- recipe list ---------------- */
async function showList() {
  topActions.innerHTML = '';
  topActions.append(publishButton());
  app.innerHTML = '<div class="list-wrap"><p class="empty"><span class="spin">⏳</span> 불러오는 중…</p></div>';
  const list = await api('/api/recipes');
  app.innerHTML = `
    <div class="list-wrap">
      <div class="list-head">
        <h1>레시피 (도전 기록)</h1>
        <a class="btn primary" href="#/new">＋ 새 레시피</a>
      </div>
      <div class="recipes">
        ${
          list.length
            ? list
                .map(
                  (r) => `<a class="recipe-row ${r.editable ? '' : 'disabled'}" href="#/edit/${esc(r.slug)}">
                <div><span class="t">${esc(r.title)}</span><span class="k">${esc(r.korean || '')}</span>
                ${r.error ? `<div class="d" style="color:var(--red)">읽을 수 없음: ${esc(r.error)}</div>` : ''}
                ${!r.editable && !r.error ? '<div class="d">.md 파일이라 여기서는 고칠 수 없어요</div>' : ''}</div>
                <span class="badge ${esc(r.status || '')}">${esc(RESULT_LABEL[r.status] || '')}</span>
                <span class="d">${esc(r.publishDate || '')}</span>
              </a>`,
                )
                .join('')
            : '<p class="empty">아직 레시피가 없어요. "새 레시피"를 눌러 시작하세요.</p>'
        }
      </div>
    </div>`;
}

/* ---------------- editor ---------------- */
function blankFields() {
  return {
    title: '',
    seoTitle: '',
    korean: '',
    romanized: '',
    description: '',
    quote: '',
    publishDate: today(),
    status: 'edible',
    photo: null,
    timeMin: 15,
    servings: 2,
    costUsd: 3,
    difficulty: 1,
    burned: 0,
    tags: [],
    category: '',
    attempts: [],
    rating: { taste: 4, feel: '', again: '' },
    nutrition: { calories: null, protein: null },
    ingredients: [],
    steps: [],
    wentWrong: '',
    photoSize: 'normal',
  };
}
function fieldsFromData(data, slug) {
  const prefix = srcPrefix(slug);
  const photo = (v) =>
    typeof v === 'string' && v.startsWith(prefix) ? { existing: v.slice(prefix.length), url: `/files/${slug}/${v.slice(prefix.length)}` } : null;
  const r = data.rating || {};
  return {
    title: str(data.title),
    seoTitle: str(data.seoTitle),
    korean: str(data.korean),
    romanized: str(data.romanized),
    description: str(data.description),
    quote: str(data.quote),
    publishDate: str(data.publishDate),
    status: data.status || 'edible',
    photo: photo(data.photo),
    timeMin: num(data.timeMin),
    servings: num(data.servings),
    costUsd: num(data.costUsd),
    difficulty: num(data.difficulty),
    burned: num(data.burned),
    tags: Array.isArray(data.tags) ? [...data.tags] : [],
    category: str(data.category),
    attempts: (data.attempts || []).map((a) => ({ result: a.result || 'disaster', title: str(a.title), note: str(a.note), photo: photo(a.photo) })),
    rating: { taste: num(r.taste), feel: str(r.feel), again: str(r.again) },
    nutrition: { calories: num(data.nutrition?.calories), protein: num(data.nutrition?.protein) },
    ingredients: (data.ingredients || []).map((g) => ({ name: str(g.name), us: str(g.us), metric: str(g.metric), pantry: str(g.pantry) })),
    steps: (data.steps || []).map((s) => ({ text: str(s.text), timerSec: num(s.timerSec) })),
    wentWrong: str(data.wentWrong),
    photoSize: data.photoSize === 'small' ? 'small' : 'normal',
  };
}

async function showEditor(slug) {
  app.innerHTML = '<div class="list-wrap"><p class="empty"><span class="spin">⏳</span> 불러오는 중…</p></div>';
  let fields, doc;
  if (slug) {
    const r = await api(`/api/recipes/${slug}`);
    fields = fieldsFromData(r.data, slug);
    try {
      doc = markdocToDoc(r.body, slug, (f) => `/files/${slug}/${f.split('/').map(encodeURIComponent).join('/')}`);
    } catch (e) {
      throw new Error(`본문을 읽는 중 문제가 생겼어요:\n${e.message}`);
    }
  } else {
    fields = blankFields();
    doc = schema.nodes.doc.createAndFill();
  }
  current = { slug: slug || '', isNew: !slug, slugTouched: false, f: fields, view: null };

  topActions.innerHTML = `<span class="save-state"></span>`;
  const back = Object.assign(document.createElement('a'), { className: 'btn ghost', href: '#/', textContent: '← 목록' });
  const preview = Object.assign(document.createElement('button'), { className: 'btn ghost', textContent: '👀 미리보기' });
  preview.title = '내 컴퓨터에서 사이트 모양 그대로 보기 (저장한 내용)';
  preview.onclick = openPreview;
  const save = Object.assign(document.createElement('button'), { className: 'btn primary', textContent: '💾 저장' });
  save.title = '저장 (Ctrl+S)';
  save.onclick = () => saveCurrent();
  topActions.prepend(back);
  topActions.append(preview, save, publishButton());

  app.innerHTML = `
    <div class="editor-wrap">
      <section class="main-col">
        <input class="title-input" id="f-title" placeholder="요리 이름 (영어) — 예: Kimchi Fried Rice" autocomplete="off" />
        <div class="slug-line" id="slug-line"></div>
        <div id="story"></div>
      </section>
      <aside class="side-col" id="side"></aside>
    </div>`;

  const title = document.getElementById('f-title');
  title.value = fields.title;
  title.title = '요리 이름 (영어). 사이트에 제목으로 보여요.';
  title.addEventListener('input', () => {
    current.f.title = title.value;
    if (current.isNew && !current.slugTouched) {
      current.slug = slugify(title.value);
      const s = document.getElementById('f-slug');
      if (s) s.value = current.slug;
    }
    setDirty(true);
  });
  renderSlug();

  current.view = createEditor(document.getElementById('story'), {
    doc,
    onChange: () => setDirty(true),
    uploadImage,
    nameFor,
  });
  renderSide();
  setDirty(false);
  if (!slug) title.focus();
}

function renderSlug() {
  const el = document.getElementById('slug-line');
  if (current.isNew) {
    el.innerHTML = `페이지 주소: koreandudecookin.com/recipes/<input id="f-slug" autocomplete="off" />/
      <span style="width:100%">요리 이름을 쓰면 자동으로 채워져요. 한 번 올린 뒤에는 바꾸지 마세요.</span>`;
    const s = document.getElementById('f-slug');
    s.value = current.slug;
    s.addEventListener('input', () => {
      current.slugTouched = true;
      current.slug = s.value.trim();
      setDirty(true);
    });
  } else {
    el.innerHTML = `페이지 주소: koreandudecookin.com/recipes/<span class="locked">${esc(current.slug)}</span>/ <span title="한 번 올린 레시피의 주소는 바꾸지 않아요 (구글 검색과 링크가 깨져요)">🔒</span>`;
  }
}

/* ---- side panel: every other field ---- */
function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
let uid = 0;
function textField(obj, key, { label, desc, required, multiline, placeholder }) {
  const id = `f${++uid}`;
  const wrap = el(`<div class="field">
    <label for="${id}">${esc(label)}${required ? ' <span class="req">*</span>' : ''}</label>
    ${desc ? `<div class="desc">${esc(desc)}</div>` : ''}
    ${multiline ? `<textarea id="${id}"></textarea>` : `<input type="text" id="${id}" autocomplete="off" />`}
  </div>`);
  const input = wrap.querySelector('input,textarea');
  input.value = obj[key] ?? '';
  if (placeholder) input.placeholder = placeholder;
  input.addEventListener('input', () => {
    obj[key] = input.value;
    setDirty(true);
  });
  return wrap;
}
function numberField(obj, key, { label, desc, required, min, max, step = 1, onInput }) {
  const id = `f${++uid}`;
  const wrap = el(`<div class="field">
    <label for="${id}">${esc(label)}${required ? ' <span class="req">*</span>' : ''}</label>
    ${desc ? `<div class="desc">${esc(desc)}</div>` : ''}
    <input type="number" id="${id}" ${min !== undefined ? `min="${min}"` : ''} ${max !== undefined ? `max="${max}"` : ''} step="${step}" />
  </div>`);
  const input = wrap.querySelector('input');
  input.value = obj[key] ?? '';
  input.addEventListener('input', () => {
    obj[key] = input.value === '' ? null : Number(input.value);
    setDirty(true);
    onInput?.();
  });
  return wrap;
}
function selectField(obj, key, { label, desc, options }) {
  const id = `f${++uid}`;
  const wrap = el(`<div class="field">
    <label for="${id}">${esc(label)}</label>
    ${desc ? `<div class="desc">${esc(desc)}</div>` : ''}
    <select id="${id}">${options.map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select>
  </div>`);
  const s = wrap.querySelector('select');
  // keep a value the list doesn't know (e.g. a pantry item that was removed) instead of losing it
  if (obj[key] && !options.some((o) => o.value === obj[key])) s.append(new Option(`${obj[key]} (목록에 없음)`, obj[key]));
  s.value = obj[key] ?? '';
  s.addEventListener('change', () => {
    obj[key] = s.value;
    setDirty(true);
  });
  return wrap;
}
function segField(obj, key, { label, options }) {
  const name = `seg${++uid}`;
  const wrap = el(`<div class="field"><div class="label">${esc(label)}</div><div class="seg">
    ${options.map((o) => `<label><input type="radio" name="${name}" value="${esc(o.value)}" />${esc(o.label)}</label>`).join('')}
  </div></div>`);
  for (const r of wrap.querySelectorAll('input')) {
    r.checked = r.value === obj[key];
    r.addEventListener('change', () => {
      obj[key] = r.value;
      setDirty(true);
      });
  }
  return wrap;
}
function photoField(obj, key, { label, desc }) {
  const wrap = el(`<div class="field"><div class="label">${esc(label)}</div>${desc ? `<div class="desc">${esc(desc)}</div>` : ''}
    <div class="photo-field"><div class="thumb"></div><div class="btns">
      <button type="button" class="btn small" data-pick>📷 사진 고르기</button>
      <button type="button" class="btn small danger" data-clear>빼기</button>
    </div></div></div>`);
  const thumb = wrap.querySelector('.thumb');
  const clear = wrap.querySelector('[data-clear]');
  const show = () => {
    const v = obj[key];
    thumb.style.backgroundImage = v ? `url("${v.url}")` : '';
    thumb.textContent = v ? '' : '🍳';
    clear.hidden = !v;
  };
  wrap.querySelector('[data-pick]').addEventListener('click', () => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif,image/avif' });
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      try {
        const up = await uploadImage(file);
        obj[key] = { upload: up.id, url: up.url };
        setDirty(true);
        show();
      } catch (e) {
        toast(e.message, 'bad');
      }
    };
    input.click();
  });
  clear.addEventListener('click', () => {
    obj[key] = null;
    setDirty(true);
    show();
  });
  show();
  return wrap;
}

/** a list of items (attempts, ingredients, steps) with add / move / delete */
function arrayField(arr, { label, desc, addText, make, summary, render }) {
  const wrap = el(`<div class="field"><div class="label">${esc(label)}</div>${desc ? `<div class="desc">${esc(desc)}</div>` : ''}<div class="items"></div>
    <button type="button" class="add-btn">＋ ${esc(addText)}</button></div>`);
  const items = wrap.querySelector('.items');
  const draw = () => {
    items.innerHTML = '';
    arr.forEach((item, i) => {
      const box = el(`<div class="item"><div class="item-head"><span class="n">${i + 1}</span><span class="sum"></span>
        <button type="button" class="icon-btn" title="위로" ${i === 0 ? 'disabled' : ''} data-up>▲</button>
        <button type="button" class="icon-btn" title="아래로" ${i === arr.length - 1 ? 'disabled' : ''} data-down>▼</button>
        <button type="button" class="icon-btn" title="삭제" data-del>🗑</button></div></div>`);
      const sum = box.querySelector('.sum');
      const upd = () => (sum.textContent = summary(item));
      render(item, box);
      box.addEventListener('input', upd);
      box.addEventListener('change', upd);
      upd();
      box.querySelector('[data-up]').onclick = () => {
        [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
        setDirty(true);
        draw();
      };
      box.querySelector('[data-down]').onclick = () => {
        [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
        setDirty(true);
        draw();
      };
      box.querySelector('[data-del]').onclick = async () => {
        if (!(await confirmBox('삭제할까요?', `${i + 1}번 "${summary(item)}"을(를) 지워요.`, '삭제', { danger: true }))) return;
        arr.splice(i, 1);
        setDirty(true);
        draw();
      };
      items.append(box);
    });
  };
  wrap.querySelector('.add-btn').onclick = () => {
    arr.push(make());
    setDirty(true);
    draw();
    items.lastElementChild?.querySelector('input[type=text],textarea')?.focus();
  };
  draw();
  return wrap;
}

function renderSide() {
  const f = current.f;
  const side = document.getElementById('side');
  side.innerHTML = '<div id="errors"></div>';
  const h = (t) => side.append(el(`<h2>${esc(t)}</h2>`));

  h('기본 정보');
  side.append(
    textField(f, 'korean', { label: '한글 이름', desc: '예: 김치볶음밥', required: true }),
    textField(f, 'romanized', { label: '로마자 이름', desc: '예: kimchi-bokkeum-bap', required: true }),
    textField(f, 'seoTitle', { label: '구글 제목 (영어, 선택)', desc: '구글 검색 결과와 브라우저 탭에만 보여요. 60자 이하. 비우면 자동으로 만들어요.' }),
    textField(f, 'description', { label: '짧은 소개 (영어)', desc: '한두 문장. 구글 검색 결과와 링크 미리보기에 보여요.', required: true, multiline: true }),
    textField(f, 'quote', { label: '카드에 들어갈 한 줄 평 (영어)', desc: '예: Finally! Medium heat was the whole secret.', required: true }),
  );
  const date = el(`<div class="field"><label for="f-date">올린 날짜 <span class="req">*</span></label><input type="date" id="f-date" /></div>`);
  const di = date.querySelector('input');
  di.value = f.publishDate;
  di.addEventListener('input', () => {
    f.publishDate = di.value;
    setDirty(true);
  });
  side.append(date);
  side.append(segField(f, 'status', { label: '현재 상태', options: RESULT_OPTIONS }));
  side.append(photoField(f, 'photo', { label: '대표 사진', desc: '요리가 가장 잘 나온 사진. 비워두면 한글 이름 카드가 대신 보여요.' }));

  h('숫자');
  const r1 = el('<div class="row2"></div>');
  r1.append(
    numberField(f, 'timeMin', { label: '조리 시간 (분)', required: true, min: 1 }),
    numberField(f, 'servings', { label: '몇 인분', required: true, min: 1 }),
  );
  const r2 = el('<div class="row2"></div>');
  r2.append(
    numberField(f, 'costUsd', { label: '재료비 (달러, 대략)', required: true, min: 0.5, step: 0.5 }),
    numberField(f, 'burned', { label: '태운 횟수', required: true, min: 0 }),
  );
  side.append(r1, r2);
  side.append(
    segField(
      { get v() { return String(f.difficulty ?? ''); }, set v(x) { f.difficulty = Number(x); } },
      'v',
      { label: '난이도 (1 쉬움 – 3 어려움)', options: [{ value: '1', label: '1 쉬움' }, { value: '2', label: '2 보통' }, { value: '3', label: '3 어려움' }] },
    ),
  );

  h('태그');
  const tags = el(`<div class="field"><div class="checks"></div></div>`);
  const known = new Set(META.tags.map((t) => t.value));
  for (const t of [...META.tags, ...f.tags.filter((x) => !known.has(x)).map((x) => ({ value: x, label: `${x} (목록에 없음)` }))]) {
    const l = el(`<label><input type="checkbox" value="${esc(t.value)}" />${esc(t.label)}</label>`);
    const c = l.querySelector('input');
    c.checked = f.tags.includes(t.value);
    c.addEventListener('change', () => {
      // keep the order of the tag list, like Keystatic's multiselect
      const on = new Set([...f.tags.filter((x) => x !== t.value), ...(c.checked ? [t.value] : [])]);
      const order = [...META.tags.map((x) => x.value), ...f.tags];
      f.tags = [...new Set(order)].filter((x) => on.has(x));
      setDirty(true);
    });
    tags.querySelector('.checks').append(l);
  }
  side.append(tags);
  side.append(
    selectField(f, 'category', {
      label: '요리 분류 (구글용)',
      desc: '구글 레시피 검색에 쓰여요.',
      options: [
        { label: '— 없음 —', value: '' },
        { label: '아침 (Breakfast)', value: 'Breakfast' },
        { label: '메인 요리 (Main course)', value: 'Main course' },
        { label: '국·찌개 (Soup)', value: 'Soup' },
        { label: '반찬 (Side dish)', value: 'Side dish' },
        { label: '간식 (Snack)', value: 'Snack' },
        { label: '디저트 (Dessert)', value: 'Dessert' },
        { label: '음료 (Drink)', value: 'Drink' },
      ],
    }),
  );

  h('도전 기록');
  side.append(
    arrayField(f.attempts, {
      label: '도전 기록 (순서대로)',
      addText: '도전 기록 추가',
      make: () => ({ result: 'disaster', title: '', note: '', photo: null }),
      summary: (a) => `${a.result} · ${a.title || '새 도전'}`,
      render: (a, box) =>
        box.append(
          segField(a, 'result', { label: '결과', options: RESULT_OPTIONS }),
          textField(a, 'title', { label: '짧은 제목 (영어)', desc: '예: Black kimchi', required: true }),
          textField(a, 'note', { label: '무슨 일이 있었나 (영어)', required: true, multiline: true }),
          photoField(a, 'photo', { label: '이번 도전 사진 (선택)', desc: '망한 사진 환영! Wall of Shame에 보여요.' }),
        ),
    }),
  );

  h('솔직 평가');
  const taste = el(`<div class="field"><label>맛 (1–5)</label><select>
    <option value="">— 없음 —</option>${[1, 2, 3, 4, 5].map((n) => `<option value="${n}">${'★'.repeat(n)}${'☆'.repeat(5 - n)} ${n}</option>`).join('')}</select></div>`);
  const ts = taste.querySelector('select');
  ts.value = f.rating.taste ?? '';
  ts.addEventListener('change', () => {
    f.rating.taste = ts.value === '' ? null : Number(ts.value);
    setDirty(true);
  });
  side.append(
    taste,
    textField(f.rating, 'feel', { label: '해보니 어땠나 (영어)', desc: '예: Easy, once the heat is right. 비워두면 평가가 안 보여요.' }),
    textField(f.rating, 'again', { label: '또 만들 건가? (영어)', desc: '예: Yes, every week' }),
  );

  h('영양 정보 (추정)');
  side.append(
    numberField(f.nutrition, 'calories', { label: '칼로리 (1인분, kcal, 추정)', desc: '예: 490. 비워두면 안 보여요.', min: 1 }),
    numberField(f.nutrition, 'protein', { label: '단백질 (1인분, g, 추정)', desc: '예: 36', min: 0 }),
  );

  h('재료와 조리 단계');
  side.append(
    arrayField(f.ingredients, {
      label: '재료 (성공한 버전이 생기면 입력)',
      addText: '재료 추가',
      make: () => ({ name: '', us: '', metric: '', pantry: '' }),
      summary: (g) => `${g.us} ${g.name}`.trim() || '새 재료',
      render: (g, box) => {
        box.append(textField(g, 'name', { label: '재료 (영어)', required: true }));
        const r = el('<div class="row2"></div>');
        r.append(
          textField(g, 'us', { label: '미국식 양', desc: '예: 2 cups, 1½ tbsp', required: true }),
          textField(g, 'metric', { label: '미터법 양', desc: '예: 300 g, 15 ml', required: true }),
        );
        box.append(r, selectField(g, 'pantry', { label: '한국 재료 연결 (대체 팁 표시)', options: [{ label: '— 없음 —', value: '' }, ...META.pantry] }));
      },
    }),
    arrayField(f.steps, {
      label: '조리 단계 (성공한 버전이 생기면 입력)',
      addText: '조리 단계 추가',
      make: () => ({ text: '', timerSec: null }),
      summary: (s) => s.text.slice(0, 60) || '새 단계',
      render: (s, box) =>
        box.append(
          textField(s, 'text', { label: '조리 단계 (영어)', required: true, multiline: true }),
          numberField(s, 'timerSec', { label: '타이머 (초, 선택)', desc: '예: 3분이면 180. 넣으면 타이머 버튼이 생겨요.', min: 1 }),
        ),
    }),
    textField(f, 'wentWrong', { label: '실수 정리: 독자가 피할 수 있게 (영어)', multiline: true }),
  );

  if (!current.isNew) {
    const dz = el(`<div class="danger-zone"><button type="button" class="btn danger">🗑 이 레시피 삭제</button>
      <div class="desc" style="margin-top:6px;font-size:12.5px;color:var(--ink-soft)">내 컴퓨터에서 지워요. 실제 사이트에서는 "사이트에 올리기"를 해야 사라져요.</div></div>`);
    dz.querySelector('button').onclick = deleteCurrent;
    side.append(dz);
  }
}

/* ---------------- save / delete ---------------- */
function showErrors(list) {
  const box = document.getElementById('errors');
  if (!box) return;
  box.innerHTML = list.length ? `<div class="error-box"><b>저장하지 못했어요. 이것들을 고쳐 주세요:</b><ul>${list.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>` : '';
  if (list.length) document.getElementById('side').scrollTo({ top: 0, behavior: 'smooth' });
}
let saving = false;
async function saveCurrent() {
  if (!current || saving) return false;
  const c = current;
  const pre = [];
  if (!c.f.title.trim()) pre.push('요리 이름 (영어)을(를) 채워 주세요');
  if (c.isNew && !SLUG_RE.test(c.slug)) pre.push('페이지 주소는 영어 소문자, 숫자, - 만 쓸 수 있어요 (예: kimchi-fried-rice)');
  if (pre.length) {
    showErrors(pre);
    return false;
  }
  saving = true;
  try {
    const f = c.f;
    const photo = (v) => (v ? (v.upload ? { upload: v.upload } : { existing: v.existing }) : null);
    const payload = {
      slug: c.slug,
      isNew: c.isNew,
      fields: {
        ...f,
        title: f.title.trim(),
        photo: photo(f.photo),
        attempts: f.attempts.map((a) => ({ ...a, photo: photo(a.photo) })),
      },
      story: docToMarkdoc(c.view.state.doc, c.slug),
      storyImages: storyImages(c.view.state.doc),
    };
    await api(`/api/recipes/${c.slug}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    showErrors([]);
    if (c.isNew) {
      c.isNew = false;
      renderSlug();
      lastHash = `#/edit/${c.slug}`;
      history.replaceState(null, '', lastHash);
      renderSide();
    }
    setDirty(false);
    toast('저장했어요 ✓', 'good');
    return true;
  } catch (e) {
    showErrors(e.message.split('\n'));
    toast('저장하지 못했어요', 'bad');
    return false;
  } finally {
    saving = false;
  }
}
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    saveCurrent();
  }
});

async function deleteCurrent() {
  const c = current;
  if (!(await confirmBox('정말 삭제할까요?', `"${c.f.title || c.slug}" 레시피와 사진을 모두 지워요. 되돌릴 수 없어요.`, '삭제', { danger: true }))) return;
  try {
    await api(`/api/recipes/${c.slug}`, { method: 'DELETE' });
    setDirty(false);
    toast('삭제했어요');
    location.hash = '#/';
  } catch (e) {
    toast(e.message, 'bad');
  }
}

/* ---------------- preview on the local site ---------------- */
async function openPreview() {
  const c = current;
  if (!c || c.isNew) return toast('먼저 저장하세요. 저장한 내용이 미리보기에 보여요.', 'bad');
  if (dirty && !(await saveCurrent())) return;
  const url = `${META.siteDev}/recipes/${c.slug}/`;
  const st = await api('/api/site-dev');
  if (st.running) return void window.open(url, '_blank');
  if (!(await confirmBox('미리보기 서버를 켤까요?', '사이트를 내 컴퓨터에서 띄워서 보여줘요. 처음엔 20~40초쯤 걸려요.', '켜기'))) return;
  await api('/api/site-dev', { method: 'POST' });
  toast('미리보기 서버를 켜는 중… 잠시만요');
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    if ((await api('/api/site-dev')).running) {
      toast('준비됐어요!', 'good');
      // a button so the browser doesn't block the new tab
      const ok = await confirmBox('미리보기 준비 완료', url, '새 탭에서 열기');
      if (ok) window.open(url, '_blank');
      return;
    }
  }
  toast('미리보기 서버가 켜지지 않았어요. site 폴더에서 npm.cmd run dev 를 직접 실행해 보세요.', 'bad');
}

/* ---------------- publish (git commit + push) ---------------- */
function publishButton() {
  const b = Object.assign(document.createElement('button'), { className: 'btn go', textContent: '🚀 사이트에 올리기' });
  b.title = '저장한 레시피를 실제 사이트(koreandudecookin.com)에 올려요';
  b.onclick = publishFlow;
  return b;
}
async function publishFlow() {
  if (current && dirty) {
    if (!(await confirmBox('먼저 저장할까요?', '저장하지 않은 내용이 있어요. 저장한 뒤에 올려요.', '저장하고 계속'))) return;
    if (!(await saveCurrent())) return;
  }
  let st;
  try {
    st = await api('/api/publish');
  } catch (e) {
    return toast(e.message, 'bad');
  }
  if (!st.changes.length) return confirmBox('올릴 게 없어요', '사이트에 이미 다 올라가 있어요. 새로 저장한 게 없어요.', '확인');
  const word = { '??': '새로', A: '새로', M: '수정', D: '삭제', R: '이름 바뀜' };
  const slugs = new Set(st.changes.map((c) => (c.file.match(/recipes\/([a-z0-9-]+)/) || [])[1]).filter(Boolean));
  const message =
    slugs.size === 1 && current && slugs.has(current.slug) ? `Recipe: ${current.f.title}` : `Update recipes: ${[...slugs].join(', ')}`;
  const html = `<ul class="changes">${st.changes
    .map((c) => `<li>${esc(word[c.code] || c.code)} · ${esc(c.file.replace(/^src\/(content|assets)\/recipes\//, ''))}</li>`)
    .join('')}</ul>`;
  const ok = await confirmBox(
    '사이트에 올릴까요?',
    `아래 ${st.changes.length}개 파일이 GitHub에 올라가고, 약 2분 뒤 koreandudecookin.com 에 반영돼요.`,
    '🚀 올리기',
    { html },
  );
  if (!ok) return;
  toast('올리는 중…');
  try {
    const r = await api('/api/publish', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message }) });
    const page = current && !current.isNew ? `\nhttps://koreandudecookin.com/recipes/${current.slug}/` : '';
    await confirmBox('올렸어요! 🎉', `약 2분 뒤 사이트에 반영돼요.${page}\n\n(${r.log})`, '확인');
  } catch (e) {
    await confirmBox('올리지 못했어요', e.message, '확인');
  }
}

/* ---------------- start ---------------- */
api('/api/meta')
  .then((m) => (META = m))
  .catch((e) => toast(`태그/재료 목록을 못 읽었어요: ${e.message}`, 'bad'))
  .finally(route);
