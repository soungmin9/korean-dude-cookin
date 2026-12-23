/* Korean Dude Cookin' — recipe writer.
   A small local web app (http://127.0.0.1:4400) that reads and writes the site's recipes
   in exactly the format the Keystatic admin uses:
     src/content/recipes/<slug>.mdoc        YAML front matter + Markdoc story
     src/assets/recipes/<slug>/...          photos (photo.jpg, attempts/0/photo.jpg, story photos)
   It only listens on this computer. Start it with "글쓰기 시작.bat" or `node server.mjs`. */
import http from 'node:http';
import fs from 'node:fs/promises';
import fss from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFile, spawn } from 'node:child_process';
import * as esbuild from 'esbuild';
import yaml from 'js-yaml';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// the tool lives in <site>/tools/writer; SITE_DIR overrides it
const SITE = path.resolve(process.env.SITE_DIR || path.join(HERE, '..', '..'));
const RECIPES = path.join(SITE, 'src', 'content', 'recipes');
const ASSETS = path.join(SITE, 'src', 'assets', 'recipes');
const UPLOADS = path.join(HERE, '.uploads');
const PORT = Number(process.env.PORT || 4400);
const SITE_DEV = 'http://127.0.0.1:4321';
const PUBLIC_PATH = '../../assets/recipes/';
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IMAGE_EXT = /^(jpe?g|png|webp|gif|avif|svg)$/i;

if (!fss.existsSync(RECIPES)) {
  console.error(`사이트 폴더를 찾을 수 없어요: ${RECIPES}`);
  process.exit(1);
}
await fs.mkdir(UPLOADS, { recursive: true });
// photos picked but never saved are kept for a week, then cleaned up
for (const f of await fs.readdir(UPLOADS)) {
  const p = path.join(UPLOADS, f);
  if (Date.now() - (await fs.stat(p)).mtimeMs > 7 * 864e5) await fs.rm(p, { force: true });
}

/* ---------------- the browser app, bundled once at start ---------------- */
const built = await esbuild.build({
  entryPoints: [path.join(HERE, 'src', 'main.js')],
  bundle: true,
  format: 'esm',
  write: false,
  minify: false,
  sourcemap: 'inline',
  target: 'es2022',
  logLevel: 'warning',
});
const APP_JS = built.outputFiles[0].contents;

/* ---------------- site data: tags and Korean pantry (read fresh each time) ---------------- */
async function siteData() {
  const out = await esbuild.build({
    stdin: {
      contents: `export { TAG_LABEL } from './src/data/tags.ts'; export { PANTRY } from './src/data/pantry.ts';`,
      resolveDir: SITE,
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    write: false,
    logLevel: 'silent',
  });
  const code = out.outputFiles[0].text;
  const mod = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
  return {
    tags: Object.entries(mod.TAG_LABEL).map(([value, label]) => ({ value, label })),
    pantry: mod.PANTRY.map((p) => ({ value: p.id, label: `${p.korean} (${p.name})` })),
  };
}

/* ---------------- reading recipes ---------------- */
function splitFile(text) {
  text = text.replace(/\r\n/g, '\n');
  if (!text.startsWith('---\n')) return { front: '', body: text };
  const end = text.indexOf('\n---\n', 3);
  if (end === -1) return { front: text.slice(4), body: '' };
  return { front: text.slice(4, end + 1), body: text.slice(end + 5) };
}
const ymd = (d) => d.toISOString().slice(0, 10);
function jsonSafe(v) {
  if (v instanceof Date) return ymd(v);
  if (Array.isArray(v)) return v.map(jsonSafe);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, jsonSafe(x)]));
  return v;
}
async function readRecipe(slug) {
  const text = await fs.readFile(path.join(RECIPES, `${slug}.mdoc`), 'utf8');
  const { front, body } = splitFile(text);
  return { slug, data: jsonSafe(yaml.load(front) || {}), body };
}
async function listRecipes() {
  const files = (await fs.readdir(RECIPES)).filter((f) => /^[^_].*\.(mdoc|md)$/.test(f));
  const out = [];
  for (const f of files) {
    const slug = f.replace(/\.(mdoc|md)$/, '');
    try {
      if (f.endsWith('.md')) {
        out.push({ slug, title: slug, editable: false });
        continue;
      }
      const { data } = await readRecipe(slug);
      out.push({ slug, title: data.title, korean: data.korean, status: data.status, publishDate: data.publishDate, editable: true });
    } catch (e) {
      out.push({ slug, title: slug, error: String(e.message || e), editable: false });
    }
  }
  return out.sort((a, b) => String(b.publishDate || '').localeCompare(String(a.publishDate || '')));
}

/** photo files (relative to the recipe's photo folder) a saved recipe points to */
function referencedPhotos(slug, data, body) {
  const prefix = `${PUBLIC_PATH}${slug}/`;
  const out = new Set();
  const add = (v) => typeof v === 'string' && v.startsWith(prefix) && out.add(v.slice(prefix.length));
  add(data.photo);
  for (const a of data.attempts || []) add(a?.photo);
  for (const m of body.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)) {
    try {
      add(decodeURI(m[1]));
    } catch {
      add(m[1]);
    }
  }
  return out;
}

/* ---------------- writing recipes, the Keystatic way ---------------- */
const isBlank = (v) => v === null || v === undefined || v === '';
/** a date js-yaml writes unquoted as 2026-12-09, like Keystatic's date field */
function yamlDate(s) {
  const d = new Date(s);
  d.toISOString = () => s;
  d.toString = () => s;
  return d;
}
/** front matter in Keystatic's field order; empty text, numbers and photos are left out */
function buildFrontmatter(f, photoPaths) {
  const o = {};
  const put = (k, v) => {
    if (!isBlank(v)) o[k] = v;
  };
  o.title = f.title;
  put('seoTitle', f.seoTitle);
  put('korean', f.korean);
  put('romanized', f.romanized);
  put('description', f.description);
  put('quote', f.quote);
  if (!isBlank(f.publishDate)) o.publishDate = yamlDate(f.publishDate);
  o.status = f.status;
  put('photo', photoPaths.photo);
  put('timeMin', f.timeMin);
  put('servings', f.servings);
  put('costUsd', f.costUsd);
  put('difficulty', f.difficulty);
  put('burned', f.burned);
  o.tags = f.tags || [];
  o.category = f.category || '';
  o.attempts = (f.attempts || []).map((a, i) => {
    const x = { result: a.result };
    if (!isBlank(a.title)) x.title = a.title;
    if (!isBlank(a.note)) x.note = a.note;
    if (!isBlank(photoPaths.attempts[i])) x.photo = photoPaths.attempts[i];
    return x;
  });
  const r = f.rating || {};
  o.rating = {};
  if (!isBlank(r.taste)) o.rating.taste = r.taste;
  if (!isBlank(r.feel)) o.rating.feel = r.feel;
  if (!isBlank(r.again)) o.rating.again = r.again;
  const n = f.nutrition || {};
  o.nutrition = {};
  if (!isBlank(n.calories)) o.nutrition.calories = n.calories;
  if (!isBlank(n.protein)) o.nutrition.protein = n.protein;
  o.ingredients = (f.ingredients || []).map((g) => {
    const x = {};
    if (!isBlank(g.name)) x.name = g.name;
    if (!isBlank(g.us)) x.us = g.us;
    if (!isBlank(g.metric)) x.metric = g.metric;
    x.pantry = g.pantry || '';
    return x;
  });
  o.steps = (f.steps || []).map((s) => {
    const x = {};
    if (!isBlank(s.text)) x.text = s.text;
    if (!isBlank(s.timerSec)) x.timerSec = s.timerSec;
    return x;
  });
  put('wentWrong', f.wentWrong);
  if (f.photoSize === 'small') o.photoSize = 'small';
  return o;
}

function validate(f) {
  const errs = [];
  const req = (v, label) => isBlank(v) && errs.push(`${label}을(를) 채워 주세요`);
  const int = (v, label, min, max) => {
    if (isBlank(v)) return errs.push(`${label}을(를) 채워 주세요`);
    if (!Number.isInteger(v) || v < min || (max !== undefined && v > max))
      errs.push(`${label}: ${min}${max !== undefined ? `–${max}` : ' 이상'} 사이의 정수여야 해요`);
  };
  req(f.title, '요리 이름 (영어)');
  req(f.korean, '한글 이름');
  req(f.romanized, '로마자 이름');
  req(f.description, '짧은 소개');
  req(f.quote, '한 줄 평');
  if (isBlank(f.publishDate) || !/^\d{4}-\d{2}-\d{2}$/.test(f.publishDate)) errs.push('올린 날짜를 골라 주세요');
  if (!['disaster', 'edible', 'nailed'].includes(f.status)) errs.push('현재 상태를 골라 주세요');
  int(f.timeMin, '조리 시간', 1);
  int(f.servings, '몇 인분', 1);
  if (typeof f.costUsd !== 'number' || f.costUsd < 0.5) errs.push('재료비는 0.5 이상이어야 해요');
  int(f.difficulty, '난이도', 1, 3);
  int(f.burned, '태운 횟수', 0);
  (f.attempts || []).forEach((a, i) => {
    req(a.title, `도전 기록 ${i + 1}의 제목`);
    req(a.note, `도전 기록 ${i + 1}의 내용`);
  });
  const t = f.rating?.taste;
  if (!isBlank(t) && (!Number.isInteger(t) || t < 1 || t > 5)) errs.push('맛 점수는 1–5 사이여야 해요');
  for (const [k, label] of [['calories', '칼로리'], ['protein', '단백질']]) {
    const v = f.nutrition?.[k];
    if (!isBlank(v) && (!Number.isInteger(v) || v < 0)) errs.push(`${label}는 0 이상의 정수여야 해요`);
  }
  (f.ingredients || []).forEach((g, i) => {
    req(g.name, `재료 ${i + 1}의 이름`);
    req(g.us, `재료 ${i + 1}의 미국식 양`);
    req(g.metric, `재료 ${i + 1}의 미터법 양`);
  });
  (f.steps || []).forEach((s, i) => {
    req(s.text, `조리 단계 ${i + 1}`);
    if (!isBlank(s.timerSec) && (!Number.isInteger(s.timerSec) || s.timerSec < 1)) errs.push(`조리 단계 ${i + 1}의 타이머는 1초 이상이어야 해요`);
  });
  return errs;
}

const insideDir = (dir, p) => {
  const rel = path.relative(dir, p);
  return rel && !rel.startsWith('..') && !path.isAbsolute(rel);
};
const safeRel = (p) => typeof p === 'string' && p.length > 0 && !p.split('/').some((s) => s === '..' || s === '' || s === '.');
async function uploadFile(id) {
  if (!/^[a-f0-9]{24}\.[a-z0-9]+$/i.test(id)) throw new Error('잘못된 사진이에요');
  return path.join(UPLOADS, id);
}

/**
 * body: { isNew, slug, fields, story, storyImages: [{filename, upload}] }
 * fields.photo / fields.attempts[i].photo: null | { existing: 'photo.jpg' } | { upload: '<id>' }
 */
async function saveRecipe(req) {
  const { slug, isNew, fields, story } = req;
  if (!SLUG_RE.test(slug || '')) throw new Error('페이지 주소는 영어 소문자, 숫자, - 만 쓸 수 있어요');
  const errs = validate(fields);
  if (errs.length) throw Object.assign(new Error(errs.join('\n')), { status: 400 });

  const file = path.join(RECIPES, `${slug}.mdoc`);
  const exists = fss.existsSync(file) || fss.existsSync(path.join(RECIPES, `${slug}.md`));
  if (isNew && exists) throw new Error(`"${slug}" 주소의 레시피가 이미 있어요. 다른 이름을 써 주세요.`);
  if (!isNew && !fss.existsSync(file)) throw new Error('이 레시피 파일을 찾을 수 없어요 (다른 곳에서 지웠나요?)');

  const dir = path.join(ASSETS, slug);
  // photos the old version pointed to: anything no longer used gets removed, like Keystatic does
  let before = new Set();
  if (!isNew) {
    const old = await readRecipe(slug);
    before = referencedPhotos(slug, old.data, old.body);
  }

  /** target path (relative to dir) → bytes */
  const writes = new Map();
  const keep = new Set();
  async function fieldPhoto(value, base) {
    if (!value) return undefined;
    let bytes, ext;
    if (value.upload) {
      const p = await uploadFile(value.upload);
      bytes = await fs.readFile(p);
      ext = path.extname(p).slice(1);
    } else if (value.existing && safeRel(value.existing)) {
      const p = path.join(dir, value.existing);
      if (!insideDir(dir, p)) throw new Error('잘못된 사진 경로');
      bytes = await fs.readFile(p);
      ext = path.extname(p).slice(1);
    } else return undefined;
    const rel = `${base}.${ext}`;
    writes.set(rel, bytes);
    keep.add(rel);
    return `${PUBLIC_PATH}${slug}/${rel}`;
  }
  const photoPaths = { photo: await fieldPhoto(fields.photo, 'photo'), attempts: [] };
  for (const [i, a] of (fields.attempts || []).entries()) photoPaths.attempts[i] = await fieldPhoto(a.photo, `attempts/${i}/photo`);
  for (const img of req.storyImages || []) {
    if (!safeRel(img.filename)) throw new Error(`잘못된 사진 이름: ${img.filename}`);
    keep.add(img.filename);
    if (img.upload) writes.set(img.filename, await fs.readFile(await uploadFile(img.upload)));
    else if (!fss.existsSync(path.join(dir, img.filename))) throw new Error(`본문 사진 파일이 없어요: ${img.filename}`);
  }

  const front = yaml.dump(buildFrontmatter(fields, photoPaths));
  const text = `---\n${front}---\n${story}`;

  for (const [rel, bytes] of writes) {
    const p = path.join(dir, rel);
    if (!insideDir(dir, p)) throw new Error('잘못된 사진 경로');
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, bytes);
  }
  await fs.writeFile(file, text, 'utf8');
  for (const rel of before) {
    if (keep.has(rel)) continue;
    const p = path.join(dir, rel);
    if (insideDir(dir, p)) await fs.rm(p, { force: true });
  }
  await removeEmptyDirs(dir);
  return { slug };
}

async function removeEmptyDirs(dir) {
  if (!fss.existsSync(dir)) return;
  for (const e of await fs.readdir(dir, { withFileTypes: true })) if (e.isDirectory()) await removeEmptyDirs(path.join(dir, e.name));
  if ((await fs.readdir(dir)).length === 0) await fs.rmdir(dir);
}

async function deleteRecipe(slug) {
  if (!SLUG_RE.test(slug)) throw new Error('잘못된 주소');
  await fs.rm(path.join(RECIPES, `${slug}.mdoc`), { force: true });
  await fs.rm(path.join(ASSETS, slug), { recursive: true, force: true });
}

/* ---------------- publishing (git) ---------------- */
const PUBLISH_PATHS = ['src/content/recipes', 'src/assets/recipes'];
function git(args) {
  return new Promise((resolve, reject) =>
    execFile('git', args, { cwd: SITE, windowsHide: true, maxBuffer: 1 << 24 }, (err, stdout, stderr) =>
      err ? reject(new Error((stderr || stdout || err.message).trim())) : resolve(stdout),
    ),
  );
}
async function publishStatus() {
  const branch = (await git(['rev-parse', '--abbrev-ref', 'HEAD'])).trim();
  const out = await git(['status', '--porcelain', '-uall', '--', ...PUBLISH_PATHS]);
  const changes = out
    .split('\n')
    .filter(Boolean)
    .map((l) => ({ code: l.slice(0, 2).trim(), file: l.slice(3).replace(/^"|"$/g, '') }));
  return { branch, changes };
}
async function publish(message) {
  const { branch, changes } = await publishStatus();
  if (branch !== 'main') throw new Error(`지금 브랜치가 main이 아니라 "${branch}"예요. 올리기를 멈췄어요.`);
  if (!changes.length) throw new Error('올릴 변경 사항이 없어요.');
  // recipes written on the live site (online Keystatic) exist only on GitHub: fetch them first
  await git(['pull', '--ff-only', 'origin', 'main']).catch((e) => {
    throw new Error(`GitHub의 최신 내용을 받아오지 못해서 올리기를 멈췄어요. 아무것도 올라가지 않았어요.\n(사이트에서 같은 레시피를 고쳤다면 이런 일이 생길 수 있어요.)\n${e.message}`);
  });
  await git(['add', '-A', '--', ...PUBLISH_PATHS]);
  // commit only the recipe files, even if other files happen to be staged
  await git(['commit', '-m', message, '--', ...PUBLISH_PATHS]);
  const push = () => git(['push', 'origin', 'main']);
  const pushed = await push()
    .catch(async () => {
      // someone saved on the live site in the meantime: put this commit on top and try once more
      await git(['pull', '--rebase', 'origin', 'main']);
      return push();
    })
    .catch((e) => {
      throw new Error(`저장(커밋)은 됐지만 GitHub로 보내지 못했어요:\n${e.message}`);
    });
  return { ok: true, count: changes.length, log: (await git(['log', '-1', '--oneline'])).trim(), pushed };
}

/* ---------------- site preview server (npm run dev in site/) ---------------- */
async function siteDevRunning() {
  try {
    const r = await fetch(SITE_DEV, { signal: AbortSignal.timeout(1500) });
    return r.status < 500;
  } catch {
    return false;
  }
}
let devChild = null;
function startSiteDev() {
  if (devChild) return;
  devChild = spawn('npm.cmd', ['run', 'dev', '--', '--port', '4321', '--host', '127.0.0.1'], {
    cwd: SITE,
    shell: true,
    windowsHide: true,
    stdio: 'ignore',
  });
  devChild.on('exit', () => (devChild = null));
}
process.on('exit', () => devChild?.kill());

/* ---------------- http ---------------- */
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
};
const send = (res, status, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) || body instanceof Uint8Array ? body : JSON.stringify(body));
};
async function readBody(req, limit = 60 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw new Error('파일이 너무 커요 (60MB 넘음)');
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}
async function serveFile(res, p) {
  try {
    const bytes = await fs.readFile(p);
    send(res, 200, bytes, TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream');
  } catch {
    send(res, 404, 'not found', 'text/plain');
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = decodeURIComponent(url.pathname);
  try {
    // only this computer's browser may use it (blocks other sites from calling it)
    const origin = req.headers.origin;
    if (req.method !== 'GET' && origin && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)) return send(res, 403, { error: 'forbidden' });

    if (req.method === 'GET' && (p === '/' || p === '/index.html')) return serveFile(res, path.join(HERE, 'public', 'index.html'));
    if (req.method === 'GET' && p === '/style.css') return serveFile(res, path.join(HERE, 'public', 'style.css'));
    if (req.method === 'GET' && p === '/app.js') return send(res, 200, APP_JS, TYPES['.js']);

    if (req.method === 'GET' && p.startsWith('/files/')) {
      const target = path.join(ASSETS, p.slice('/files/'.length));
      if (!insideDir(ASSETS, target)) return send(res, 403, 'no', 'text/plain');
      return serveFile(res, target);
    }
    if (req.method === 'GET' && p.startsWith('/uploads/')) return serveFile(res, await uploadFile(p.slice('/uploads/'.length)));

    if (req.method === 'GET' && p === '/api/meta') return send(res, 200, { ...(await siteData()), siteDev: SITE_DEV });
    if (req.method === 'GET' && p === '/api/recipes') return send(res, 200, await listRecipes());
    const m = p.match(/^\/api\/recipes\/([^/]+)$/);
    if (m && req.method === 'GET') {
      if (!SLUG_RE.test(m[1])) return send(res, 404, { error: '없는 레시피' });
      const r = await readRecipe(m[1]);
      return send(res, 200, r);
    }
    if (m && req.method === 'PUT') {
      const body = JSON.parse((await readBody(req)).toString('utf8'));
      if (body.slug !== m[1]) return send(res, 400, { error: '주소가 맞지 않아요' });
      return send(res, 200, await saveRecipe(body));
    }
    if (m && req.method === 'DELETE') {
      await deleteRecipe(m[1]);
      return send(res, 200, { ok: true });
    }
    if (req.method === 'POST' && p === '/api/upload') {
      const name = url.searchParams.get('name') || 'photo.jpg';
      let ext = (path.extname(name).slice(1) || 'jpg').toLowerCase();
      if (!IMAGE_EXT.test(ext)) return send(res, 400, { error: `이 사진 형식(.${ext})은 쓸 수 없어요. JPG, PNG, WebP로 올려 주세요.` });
      const id = `${crypto.randomBytes(12).toString('hex')}.${ext}`;
      await fs.writeFile(path.join(UPLOADS, id), await readBody(req));
      return send(res, 200, { id, url: `/uploads/${id}`, ext });
    }
    if (req.method === 'GET' && p === '/api/publish') return send(res, 200, await publishStatus());
    if (req.method === 'POST' && p === '/api/publish') {
      const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
      return send(res, 200, await publish(String(body.message || 'Update recipes')));
    }
    if (req.method === 'GET' && p === '/api/site-dev') return send(res, 200, { running: await siteDevRunning(), url: SITE_DEV });
    if (req.method === 'POST' && p === '/api/site-dev') {
      if (!(await siteDevRunning())) startSiteDev();
      return send(res, 200, { starting: true, url: SITE_DEV });
    }
    send(res, 404, { error: 'not found' });
  } catch (e) {
    send(res, e.status || 500, { error: String(e.message || e) });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${PORT}`;
  console.log(`\n  Korean Dude Cookin' 글쓰기 도구가 켜졌어요: ${url}\n  사이트 폴더: ${SITE}\n  끄려면 이 창을 닫으세요.\n`);
  if (process.argv.includes('--open')) spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
});
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.log(`이미 켜져 있어요: http://127.0.0.1:${PORT}`);
    if (process.argv.includes('--open')) spawn('cmd', ['/c', 'start', '', `http://127.0.0.1:${PORT}`], { detached: true, stdio: 'ignore' }).unref();
    process.exit(0);
  }
  throw e;
});

