// Server tanpa dependency: halaman publik (SSR), panel admin, API simpan konten, upload gambar.
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { defaults, sanitize, schema } from './content.js';
import { render } from './view.js';
import * as store from './store.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const MAX_UPLOAD = (store.onBlob ? 4 : 6) * 1024 * 1024; // Vercel membatasi body fungsi sekitar 4,5 MB
const TYPE = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };

const PASSWORD = process.env.ADMIN_PASSWORD || (store.onBlob ? '' : store.persisted('.admin-password', () => {
  const p = randomBytes(9).toString('base64url');
  console.log(`\n  Password admin dibuat otomatis: ${p}\n  Atur ADMIN_PASSWORD untuk menggantinya.\n`);
  return p;
}));
// Kunci sesi diturunkan dari ADMIN_PASSWORD supaya login tetap sah di host serverless atau yang punya banyak instance.
const SECRET = process.env.SESSION_SECRET || (process.env.ADMIN_PASSWORD
  ? createHmac('sha256', 'sesi').update(PASSWORD).digest('hex')
  : store.onBlob ? randomBytes(32).toString('hex') : store.persisted('.secret', () => randomBytes(32).toString('hex')));

// Konten tersimpan + default untuk kolom yang belum ada di file (mis. setelah versi baru menambah kolom).
const withDefaults = (saved) => Object.fromEntries(schema.map((s) => [s.id, Object.fromEntries(s.fields.map((f) => [f.k, saved?.[s.id]?.[f.k] ?? defaults[s.id][f.k]]))]));
let cache = { v: null, t: 0 };
async function getContent(fresh = false) {
  if (!fresh && cache.v && (!store.onBlob || Date.now() - cache.t < 30000)) return cache.v;
  cache = { v: sanitize(withDefaults(await store.loadRaw(fresh))), t: Date.now() };
  return cache.v;
}

const sha = (s) => createHash('sha256').update(s).digest();
const sign = (s) => createHmac('sha256', SECRET).update(s).digest('base64url');
const mint = () => { const exp = Date.now() + 7 * 864e5; return `${exp}.${sign(String(exp))}`; };
function authed(req) {
  const m = /(?:^|;\s*)sid=([^;]+)/.exec(req.headers.cookie || '');
  const [exp, sig] = (m?.[1] || '').split('.');
  if (!exp || !sig || +exp < Date.now()) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign(exp));
  return a.length === b.length && timingSafeEqual(a, b);
}

// shortcut: batas gagal login global (bukan per IP), 10 per 10 menit; ganti ke per IP kalau traffic ramai.
let fails = [];

const HEAD = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: https://*.public.blob.vercel-storage.com; style-src 'self' https://api.fontshare.com https://fonts.googleapis.com; font-src https://cdn.fontshare.com https://fonts.gstatic.com; script-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};
function send(res, status, body, type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(status, { ...HEAD, 'Content-Type': type, ...extra });
  res.end(body);
}
const json = (res, status, obj, extra) => send(res, status, JSON.stringify(obj), 'application/json; charset=utf-8', { 'Cache-Control': 'no-store', ...extra });

async function readBody(req, max) {
  const chunks = [];
  let n = 0;
  for await (const c of req) {
    n += c.length;
    if (n > max) throw Object.assign(new Error('Berkas terlalu besar.'), { status: 413 });
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

function sniff(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'webp';
  if (b.subarray(0, 4).toString() === 'GIF8') return 'gif';
  return null;
}

async function file(res, full, cache) {
  try {
    const buf = await readFile(full);
    send(res, 200, buf, MIME[path.extname(full)] || 'application/octet-stream', { 'Cache-Control': cache });
  } catch { send(res, 404, 'Tidak ditemukan'); }
}

async function api(req, res, url) {
  if (url.pathname === '/api/login' && req.method === 'POST') {
    const now = Date.now();
    fails = fails.filter((t) => now - t < 6e5);
    if (fails.length >= 10) return json(res, 429, { error: 'Terlalu banyak percobaan. Coba lagi 10 menit lagi.' });
    const { password = '' } = JSON.parse((await readBody(req, 2048)).toString() || '{}');
    if (!PASSWORD) return json(res, 500, { error: 'ADMIN_PASSWORD belum diisi di pengaturan hosting.' });
    if (!timingSafeEqual(sha(String(password)), sha(PASSWORD))) { fails.push(now); return json(res, 401, { error: 'Password salah.' }); }
    const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    return json(res, 200, { ok: true }, { 'Set-Cookie': `sid=${mint()}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${secure}` });
  }
  if (url.pathname === '/api/logout' && req.method === 'POST') return json(res, 200, { ok: true }, { 'Set-Cookie': 'sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' });
  if (!authed(req)) return json(res, 401, { error: 'Silakan masuk dulu.' });
  if (req.headers['x-admin'] !== '1' && req.method !== 'GET') return json(res, 403, { error: 'Permintaan ditolak.' });

  if (url.pathname === '/api/content' && req.method === 'GET') return json(res, 200, { content: await getContent(true), schema });
  if (url.pathname === '/api/content' && req.method === 'PUT') {
    const next = sanitize(JSON.parse((await readBody(req, 512 * 1024)).toString()));
    await store.saveRaw(next);
    cache = { v: next, t: Date.now() };
    return json(res, 200, { content: next });
  }
  if (url.pathname === '/api/upload' && req.method === 'POST') {
    const buf = await readBody(req, MAX_UPLOAD);
    const ext = sniff(buf);
    if (!ext) return json(res, 415, { error: 'Format harus JPG, PNG, WebP, atau GIF.' });
    const name = `${randomBytes(8).toString('hex')}.${ext}`;
    return json(res, 200, { url: await store.saveImage(buf, name, TYPE[ext]) });
  }
  return json(res, 404, { error: 'Tidak ditemukan.' });
}

export async function handle(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    const p = decodeURIComponent(url.pathname);
    if (p.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Metode tidak diizinkan');
    if (p === '/healthz') return send(res, 200, 'ok');
    if (p === '/') return send(res, 200, render(await getContent()), MIME['.html'], { 'Cache-Control': 'no-cache' });
    if (p === '/admin' || p === '/admin/') return await file(res, path.join(PUBLIC, 'admin.html'), 'no-cache');
    const up = /^\/uploads\/([a-f0-9]{16}\.(?:jpg|png|webp|gif))$/.exec(p);
    if (up) return await file(res, path.join(store.UPLOADS, up[1]), 'public, max-age=31536000, immutable');
    const full = path.join(PUBLIC, p);
    if (!full.startsWith(PUBLIC + path.sep) || path.basename(full).startsWith('.') || path.basename(full) === 'admin.html') return send(res, 404, 'Tidak ditemukan');
    return await file(res, full, 'public, max-age=300');
  } catch (e) {
    const status = e.status || (e instanceof SyntaxError ? 400 : 500);
    if (status === 500) console.error(e);
    json(res, status, { error: status === 500 ? 'Terjadi kesalahan di server.' : e.message });
  }
}
export const server = http.createServer(handle);
export default handle; // Vercel (preset Node) mencari export default di server.js

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT || 3000;
  server.listen(port, '0.0.0.0', () => console.log(`Portofolio jalan di http://localhost:${port}  (admin: /admin)`));
}
