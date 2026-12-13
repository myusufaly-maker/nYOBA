import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

process.env.DATA_DIR = mkdtempSync(path.join(tmpdir(), 'porto-'));
process.env.ADMIN_PASSWORD = 'rahasia-test';
const { server } = await import('./server.js');
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;
const call = (p, o = {}) => fetch(base + p, { ...o, headers: { 'X-Admin': '1', ...o.headers } });
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
let cookie;

test.after(() => server.close());

test('halaman publik tampil dan admin dilindungi', async () => {
  assert.match(await (await call('/')).text(), /Angka yang membantu memutuskan/);
  assert.equal((await call('/api/content')).status, 401);
  assert.equal((await call('/api/login', { method: 'POST', body: '{"password":"salah"}' })).status, 401);
  const ok = await call('/api/login', { method: 'POST', body: '{"password":"rahasia-test"}' });
  assert.equal(ok.status, 200);
  cookie = ok.headers.get('set-cookie').split(';')[0];
});

test('simpan: schema dipaksa, HTML di-escape, gambar palsu dibuang', async () => {
  const { content } = await (await call('/api/content', { headers: { cookie } })).json();
  content.site.name = '<script>alert(1)</script>';
  content.site.photo = 'https://evil.example/x.png';
  content.work.items[0].link = 'javascript:alert(1)';
  content.extra = { hack: 1 };
  const put = await call('/api/content', { method: 'PUT', headers: { cookie }, body: JSON.stringify(content) });
  const saved = (await put.json()).content;
  assert.equal(saved.site.photo, '');
  assert.equal(saved.work.items[0].link, '');
  assert.equal(saved.extra, undefined);
  const html = await (await call('/')).text();
  assert.ok(!html.includes('<script>alert(1)'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('upload: hanya gambar sungguhan, dan bisa disajikan', async () => {
  const bad = await call('/api/upload', { method: 'POST', headers: { cookie }, body: Buffer.from('<svg onload=alert(1)>') });
  assert.equal(bad.status, 415);
  const good = await call('/api/upload', { method: 'POST', headers: { cookie }, body: PNG });
  const { url } = await good.json();
  const img = await call(url);
  assert.equal(img.headers.get('content-type'), 'image/png');
  assert.equal((await call('/api/upload', { method: 'POST', body: PNG })).status, 401);
});

test('path traversal dan file internal tertutup', async () => {
  for (const p of ['/..%2Fserver.js', '/%2e%2e/content.js', '/../package.json', '/uploads/../../server.js', '/admin.html'])
    assert.equal((await call(p)).status, 404, p);
});

test('foto dari Vercel Blob diterima, host lain ditolak', async () => {
  const { content } = await (await call('/api/content', { headers: { cookie } })).json();
  content.site.photo = 'https://abc123.public.blob.vercel-storage.com/uploads/0123456789abcdef.jpg';
  content.work.items[0].image = 'https://evil.example/uploads/0123456789abcdef.jpg';
  const saved = (await (await call('/api/content', { method: 'PUT', headers: { cookie }, body: JSON.stringify(content) })).json()).content;
  assert.equal(saved.site.photo, content.site.photo);
  assert.equal(saved.work.items[0].image, '');
});
