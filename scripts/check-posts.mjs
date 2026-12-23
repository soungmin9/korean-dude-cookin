#!/usr/bin/env node
/* Post checker: reads every recipe (src/content/recipes/*.mdoc) and reports, in Korean,
   what a reader or Google would trip over: SEO, photos, recipe content and AI-sounding phrasing.
   It only reads files and never changes them.

   npm run check                 every recipe
   npm run check -- tofu         recipes whose file name contains "tofu"

   ❌ must fix (the page can break or the recipe is wrong) · ⚠️ worth a look · 💡 tip
   Exit code 1 when there is at least one ❌, so it can also run on GitHub later. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RECIPES = path.join(ROOT, 'src/content/recipes');
const ASSETS = path.join(ROOT, 'src/assets/recipes');
const SITE = "Korean Dude Cookin'";

/* ---------- limits (change here) ---------- */
const DESC_MIN = 110, DESC_MAX = 155; // Google cuts snippets at about 155 characters
const TITLE_TAG_MAX = 60; // seoTitle, or "<title> (<romanized>) | Korean Dude Cookin'"
const QUOTE_MAX = 70;
const WORDS_MIN = 300;
const PHOTO_KB_MAX = 350;
const PHOTO_PX_MAX = 2000;
const TALL_RATIO = 1.6; // height / width above this: a phone photo with a lot of empty space, worth cropping

/* ---------- phrases that make writing sound machine-made ---------- */
const AI_PHRASES = [
  "here's the thing", "here's the funny part", "here's the kicker", "here's the secret", 'the whole trick', 'the secret is',
  'game changer', 'game-changer', 'delve', 'elevate', 'in conclusion', "let's dive", 'dive into', 'whether you', "it's not just",
  'not just a', "it's all about", 'trust me', 'level up', 'a testament', 'journey', "in today's", 'mouthwatering', 'mouth-watering',
  'unleash', 'taste buds', 'seamless', 'vibrant', 'nestled', 'tantalizing', 'symphony of', 'burst of flavor', 'culinary',
  'look no further', 'the best part?', 'the result?', 'the verdict?', 'spoiler:', 'pro tip', 'hack', 'next level', 'to die for',
  'packed with flavor', 'a match made in heaven', 'comfort in a bowl', 'perfectly', 'absolutely', 'truly', 'simply put',
];
const STOP = new Set(('a an the and or but if then so to of in on at for with from by as is are was were be been it its it\'s i i\'m my me we you your ' +
  'this that these those there here they them their he she his her not no do did does done have has had will would can could just ' +
  'into out up down over about after before again more most some any all one two each very too than when what which who how ' +
  'until while also still get got make made go went like').split(' '));

/* ---------- small helpers ---------- */
const problems = [];
let current = '';
const add = (level, area, msg, line) => problems.push({ file: current, level, area, msg, line });
const ICON = { error: '❌', warn: '⚠️ ', tip: '💡' };

function splitFile(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return null;
  return { front: m[1], body: m[2], bodyStart: m[1].split('\n').length + 2 };
}

/** body text without Markdoc tags, images and markdown symbols, for counting words */
function plainText(body) {
  return body
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\{%[^%]*%\}/g, ' ')
    .replace(/^#+\s*/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/[*_`>]/g, ' ');
}
const words = (s) => s.toLowerCase().match(/[a-z][a-z'’-]*/g) ?? [];
const sentences = (s) => s.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
const lineOf = (body, idx, start) => start + body.slice(0, idx).split('\n').length - 1;

async function photoInfo(file) {
  const meta = await sharp(file).metadata();
  // a 12×12 gray thumbnail is enough to spot the same photo saved twice
  const tiny = await sharp(file).rotate().resize(12, 12, { fit: 'fill' }).grayscale().raw().toBuffer();
  return { w: meta.width, h: meta.height, orientation: meta.orientation, kb: Math.round(fs.statSync(file).size / 1024), tiny };
}
const sameish = (a, b) => {
  let d = 0;
  for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]);
  return d / a.length < 6;
};

/* ---------- checks for one recipe ---------- */
async function checkRecipe(file) {
  const slug = path.basename(file, '.mdoc');
  current = slug;
  const parts = splitFile(fs.readFileSync(file, 'utf8'));
  if (!parts) return add('error', '형식', '맨 위의 --- 정보 칸을 읽을 수 없어요.');
  let d;
  try {
    d = yaml.load(parts.front);
  } catch (e) {
    return add('error', '형식', `맨 위 정보 칸에 문법 오류가 있어요: ${e.message.split('\n')[0]}`);
  }
  const { body, bodyStart } = parts;
  const text = plainText(body);
  const allWords = words(text);
  const status = d.status;
  const hasRecipe = (d.ingredients?.length ?? 0) > 0 && (d.steps?.length ?? 0) > 0;

  /* ===== SEO ===== */
  const titleTag = d.seoTitle || `${d.title} (${d.romanized}) | ${SITE}`;
  if (titleTag.length > TITLE_TAG_MAX)
    add('warn', 'SEO', `브라우저·구글 제목이 ${titleTag.length}자라 끝이 잘릴 수 있어요 (${TITLE_TAG_MAX}자 이하 권장): "${titleTag}"`);
  const desc = String(d.description ?? '').trim();
  if (desc.length > DESC_MAX) add('warn', 'SEO', `짧은 소개가 ${desc.length}자예요. 구글 검색 결과에서 ${DESC_MAX}자 근처에서 잘려요.`);
  else if (desc.length < DESC_MIN) add('tip', 'SEO', `짧은 소개가 ${desc.length}자로 짧아요. ${DESC_MIN}~${DESC_MAX}자면 검색 결과에 더 많이 보여요.`);
  const key = words(d.title).filter((w) => !STOP.has(w));
  const descWords = new Set(words(desc));
  if (key.length && !key.some((w) => descWords.has(w)))
    add('warn', 'SEO', `짧은 소개에 요리 이름 단어(${key.join(', ')})가 없어요. 검색어와 맞으면 클릭이 늘어요.`);
  const firstPara = sentences(text.trim().split(/\n\s*\n/).find((p) => p.trim()) ?? '').join(' ');
  if (key.length && !key.some((w) => new Set(words(firstPara)).has(w)))
    add('tip', 'SEO', `첫 문단에 요리 이름 단어(${key.join(', ')})가 없어요. 첫 문단에 한 번 나오면 검색에 유리해요.`);
  if (allWords.length < WORDS_MIN) add('warn', 'SEO', `본문이 ${allWords.length}단어예요. ${WORDS_MIN}단어 이상이면 검색에 더 잘 걸려요.`);
  const h2 = [...body.matchAll(/^##\s+(.+)$/gm)];
  if (h2.length < 2) add('tip', 'SEO', '소제목(##)이 2개 미만이에요. 소제목이 있으면 읽기 쉽고 구글도 내용을 더 잘 이해해요.');
  if (body.match(/^#\s+/m)) add('warn', 'SEO', '본문에 큰 제목(#)이 있어요. 페이지 제목과 겹치니 소제목(##)을 쓰세요.', lineOf(body, body.search(/^#\s+/m), bodyStart));
  if (!d.photo) add('warn', 'SEO', '대표 사진이 없어요. 레시피 목록과 공유 미리보기에 사진이 안 나와요.');
  if (!(d.tags?.length)) add('tip', 'SEO', '태그가 없어요. 레시피 목록의 필터에 안 걸려요.');

  /* ===== photos ===== */
  const prefix = `../../assets/recipes/${slug}/`;
  const refs = []; // { rel, where, alt, title, line, inStory }
  if (d.photo) refs.push({ rel: d.photo, where: '대표 사진' });
  (d.attempts ?? []).forEach((a, i) => a.photo && refs.push({ rel: a.photo, where: `도전 기록 #${i + 1} 사진` }));
  for (const m of body.matchAll(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g)) {
    refs.push({ rel: decodeURI(m[2]), where: '본문 사진', alt: m[1], title: m[3], line: lineOf(body, m.index, bodyStart), inStory: true });
  }
  const storyPhotos = [];
  const tall = [];
  for (const r of refs) {
    if (/^https?:/.test(r.rel)) continue;
    const name = r.rel.startsWith(prefix) ? r.rel.slice(prefix.length) : null;
    if (!name) { add('error', '사진', `${r.where} 경로가 이 레시피 폴더가 아니에요: ${r.rel}`, r.line); continue; }
    const abs = path.join(ASSETS, slug, name);
    if (!fs.existsSync(abs)) { add('error', '사진', `${r.where} 파일이 없어요: ${name} (사이트 빌드가 실패해요)`, r.line); continue; }
    const info = await photoInfo(abs);
    if (info.kb > PHOTO_KB_MAX) add('warn', '사진', `${name}: ${info.kb}KB로 커요. 긴 쪽 1600px 정도로 줄이면 저장소가 가벼워져요.`, r.line);
    if (Math.max(info.w, info.h) > PHOTO_PX_MAX) add('tip', '사진', `${name}: ${info.w}×${info.h}px. 사이트에는 1600px이면 충분해요.`, r.line);
    if (info.orientation && info.orientation !== 1) add('tip', '사진', `${name}: 회전 정보가 붙어 있어요. 사이트에서 방향이 맞는지 한 번 보세요.`, r.line);
    if (r.inStory) {
      if (info.h / info.w > TALL_RATIO) tall.push(name);
      if (!r.alt || r.alt.trim().length < 8) add('warn', 'SEO', `${name}: 사진 설명(alt, 영어)이 없거나 너무 짧아요. 구글 이미지 검색과 시각장애인 독자에게 필요해요.`, r.line);
      if (!r.title) add('tip', '사진', `${name}: 사진 아래 손글씨 설명(제목)이 없어요.`, r.line);
      storyPhotos.push({ name, line: r.line, tiny: info.tiny });
    }
  }
  if (tall.length)
    add('tip', '사진', `세로로 긴 휴대폰 사진 ${tall.length}장: 위아래가 비어 있는 사진은 조금 잘라도 좋아요 (${tall.join(', ')})`);
  for (let i = 0; i < storyPhotos.length; i++)
    for (let j = i + 1; j < storyPhotos.length; j++)
      if (storyPhotos[i].name === storyPhotos[j].name || sameish(storyPhotos[i].tiny, storyPhotos[j].tiny))
        add('warn', '사진', `${storyPhotos[i].name}와 ${storyPhotos[j].name}가 같은 사진 같아요.`, storyPhotos[j].line);
  // files in the folder that nothing uses: they still go to GitHub and make it heavier
  const dir = path.join(ASSETS, slug);
  if (fs.existsSync(dir)) {
    const used = new Set(refs.map((r) => r.rel.replace(prefix, '')));
    for (const f of fs.readdirSync(dir, { recursive: true })) {
      const rel = String(f).replaceAll('\\', '/');
      if (fs.statSync(path.join(dir, rel)).isFile() && !used.has(rel)) add('warn', '사진', `안 쓰는 사진 파일이 폴더에 있어요: ${rel} (지워도 돼요)`);
    }
  }

  /* ===== recipe content ===== */
  if ((status === 'edible' || status === 'nailed') && !hasRecipe)
    add('error', '내용', `상태가 "${status === 'nailed' ? '성공' : '먹을 만함'}"인데 재료나 조리 순서가 비어 있어요.`);
  if (status === 'disaster' && hasRecipe) add('tip', '내용', '상태가 "망함"인데 레시피가 있어요. 성공한 버전이면 상태를 바꿔 주세요.');
  if (!d.attempts?.length) add('warn', '내용', '도전 기록이 없어요. 사이트의 "Attempt #" 표시가 0이 돼요.');
  else if (d.attempts.at(-1).result !== status)
    add('warn', '내용', `현재 상태(${status})와 마지막 도전 결과(${d.attempts.at(-1).result})가 달라요.`);
  if (status !== 'disaster' && !d.rating?.feel) add('tip', '내용', '솔직 평가(해보니 어땠나)가 비어 있어서 평가 칸이 안 보여요.');
  if (String(d.quote ?? '').length > QUOTE_MAX) add('tip', '내용', `카드 한 줄 평이 ${d.quote.length}자예요. 카드에서 짧을수록 눈에 잘 띄어요.`);
  if (d.publishDate && new Date(d.publishDate) > new Date(Date.now() + 864e5)) add('warn', '내용', `올린 날짜(${d.publishDate})가 미래예요.`);
  for (const [i, ing] of (d.ingredients ?? []).entries()) {
    if (!String(ing.us ?? '').trim() || !String(ing.metric ?? '').trim()) add('error', '내용', `재료 ${i + 1}(${ing.name})의 미국식 양이나 미터법 양이 비어 있어요.`);
    if (/\b(cups?|oz|tbsp|tsp|lbs?)\b/i.test(ing.metric ?? '')) add('warn', '내용', `재료 "${ing.name}"의 미터법 칸에 미국 단위가 있어요: ${ing.metric}`);
    if (/\b(g|ml|kg|l)\b/.test(ing.us ?? '') && !/\(/.test(ing.us)) add('warn', '내용', `재료 "${ing.name}"의 미국식 칸에 미터법 단위가 있어요: ${ing.us}`);
  }
  // every temperature needs both scales; and check the conversion
  const all = `${body}\n${yaml.dump(d.attempts ?? [])}\n${yaml.dump(d.steps ?? [])}`;
  for (const m of all.matchAll(/(\d{2,3})(?:\s*[–-]\s*(\d{2,3}))?\s*°C/g)) {
    const near = all.slice(m.index, m.index + 40);
    const f = near.match(/(\d{2,3})(?:\s*[–-]\s*(\d{2,3}))?\s*°F/);
    if (!f) add('warn', '내용', `${m[0]} 옆에 화씨(°F)가 없어요. 미국 독자는 °F를 봐요.`);
    else {
      const want = Math.round((Number(m[1]) * 9) / 5 + 32);
      if (Math.abs(want - Number(f[1])) > 6) add('error', '내용', `${m[1]}°C는 약 ${want}°F인데 ${f[1]}°F로 적혀 있어요.`);
    }
  }
  if (/\bcalorie|kcal|\blose weight|\bburns? fat|healthy\b/i.test(text))
    add('tip', '내용', '칼로리·건강 이야기가 있어요. 확인한 사실인지, "읽었다/들었다" 정도로 썼는지 한 번 보세요.');

  /* ===== AI-sounding writing ===== */
  const lower = body.toLowerCase();
  for (const p of AI_PHRASES) {
    const re = new RegExp(`(^|[^a-z])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`, 'g');
    for (const m of lower.matchAll(re)) add('warn', 'AI 말투', `AI 글에 흔한 표현: "${p}"`, lineOf(body, m.index, bodyStart));
  }
  const dashes = (body.match(/—/g) ?? []).length;
  if (dashes > 2) add('warn', 'AI 말투', `긴 줄표(—)가 ${dashes}개예요. AI 글의 대표적인 버릇이라 쉼표나 마침표로 바꾸는 게 좋아요.`);
  const bangs = (text.match(/!/g) ?? []).length;
  if (bangs > 3) add('tip', 'AI 말투', `느낌표가 ${bangs}개예요. 많으면 광고 글처럼 보여요.`);
  // "Not a recipe tip. Just a fact." style
  for (const m of body.matchAll(/\bNot (?:a |an |the )?[^.!?\n]{1,30}\.\s+Just\b/g))
    add('warn', 'AI 말투', `"Not ~. Just ~." 짝 문장: "${m[0].slice(0, 50)}"`, lineOf(body, m.index, bodyStart));
  // three short fragments in a row: "One potato. One slicer. One air fryer."
  // and a paragraph that opens with a one-word sentence: "Water. If the slices..."
  let offset = 0;
  for (const para of body.split(/\n\s*\n/)) {
    const clean = para.replace(/\{%[^%]*%\}/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').trim();
    if (clean && !/^[#-]/.test(clean)) {
      const ss = sentences(clean);
      // a run of 3+ very short sentences is reported once
      for (let i = 0; i + 2 < ss.length; i++) {
        if (![ss[i], ss[i + 1], ss[i + 2]].every((s) => words(s).length <= 3)) continue;
        let end = i + 3;
        while (end < ss.length && words(ss[end]).length <= 3) end++;
        add('warn', 'AI 말투', `아주 짧은 문장이 ${end - i}개 연달아 있어요: "${ss.slice(i, end).join(' ').slice(0, 80)}"`, lineOf(body, offset, bodyStart));
        i = end - 1;
      }
      if (ss.length > 1 && /^[A-Z][a-z]+[.!]$/.test(ss[0]) && !/^(Yes|No|Okay|OK|Nope|Yep|Done|Wow)\.$/.test(ss[0]))
        add('tip', 'AI 말투', `문단이 한 단어 문장으로 시작해요: "${ss[0]} ${ss[1].slice(0, 30)}…"`, lineOf(body, offset, bodyStart));
      // two short sentences with the same shape: "Wet potatoes steam. Dry potatoes crisp."
      for (let i = 0; i + 1 < ss.length; i++) {
        const a = words(ss[i]), b = words(ss[i + 1]);
        if (a.length >= 2 && a.length <= 4 && a.length === b.length && a.at(-2) === b.at(-2) && a[0] !== b[0])
          add('tip', 'AI 말투', `명언처럼 짝 맞춘 문장: "${ss[i]} ${ss[i + 1]}"`, lineOf(body, offset, bodyStart));
      }
    }
    offset += para.length + 2;
  }
  // the same word over and over
  const counts = new Map();
  for (const w of allWords) if (!STOP.has(w) && w.length > 3 && !key.includes(w)) counts.set(w, (counts.get(w) ?? 0) + 1);
  const repeated = [...counts].filter(([, n]) => n >= 6).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (repeated.length) add('tip', 'AI 말투', `같은 단어가 자주 나와요: ${repeated.map(([w, n]) => `${w}(${n})`).join(', ')}`);
  // sentences that are all about the same length read like a machine
  const lens = sentences(text.replace(/\n+/g, ' ')).map((s) => words(s).length).filter((n) => n > 0);
  if (lens.length >= 12) {
    const avg = lens.reduce((a, b) => a + b, 0) / lens.length;
    const sd = Math.sqrt(lens.reduce((a, b) => a + (b - avg) ** 2, 0) / lens.length);
    if (sd / avg < 0.35) add('tip', 'AI 말투', '문장 길이가 다 비슷해요. 짧은 문장과 긴 문장을 섞으면 사람 글처럼 읽혀요.');
  }
}

/* ---------- run ---------- */
const filter = process.argv[2];
const files = fs.readdirSync(RECIPES).filter((f) => f.endsWith('.mdoc') && (!filter || f.includes(filter)));
if (!files.length) { console.log(filter ? `"${filter}"가 들어간 레시피가 없어요.` : '레시피가 없어요.'); process.exit(0); }
for (const f of files) await checkRecipe(path.join(RECIPES, f));

const ORDER = ['SEO', '사진', '내용', 'AI 말투', '형식'];
let errors = 0;
for (const f of files.map((x) => path.basename(x, '.mdoc'))) {
  const mine = problems.filter((p) => p.file === f);
  const e = mine.filter((p) => p.level === 'error').length, w = mine.filter((p) => p.level === 'warn').length;
  errors += e;
  console.log(`\n━━ ${f}  ${e ? `❌ ${e}` : ''}${w ? `  ⚠️  ${w}` : ''}${!e && !w ? '✅ 통과' : ''}`);
  for (const area of ORDER) {
    const list = mine.filter((p) => p.area === area);
    if (!list.length) continue;
    console.log(`  [${area}]`);
    for (const p of list.sort((a, b) => ['error', 'warn', 'tip'].indexOf(a.level) - ['error', 'warn', 'tip'].indexOf(b.level)))
      console.log(`   ${ICON[p.level]} ${p.msg}${p.line ? `  (${p.line}번째 줄)` : ''}`);
  }
}
console.log(`\n${files.length}개 글 점검 끝. ❌ 고쳐야 함 ${errors}개 · ⚠️ 확인 필요 ${problems.filter((p) => p.level === 'warn').length}개 · 💡 팁 ${problems.filter((p) => p.level === 'tip').length}개`);
console.log('AI 말투 항목은 참고용이에요. 말투가 본인 것이면 그대로 둬도 돼요.');
process.exit(errors ? 1 : 0);
