// Penyimpanan: folder DATA_DIR (VPS, Docker, Railway) atau Vercel Blob (otomatis bila BLOB_READ_WRITE_TOKEN atau BLOB_STORE_ID ada).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const onBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
export const DATA = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
export const UPLOADS = path.join(DATA, 'uploads');
const FILE = path.join(DATA, 'content.json');

if (!onBlob) await mkdir(UPLOADS, { recursive: true });

// Rahasia kecil yang dibuat sekali dan disimpan di DATA_DIR (hanya mode folder).
export const persisted = (name, make) => {
  const f = path.join(DATA, name);
  if (existsSync(f)) return readFileSync(f, 'utf8').trim();
  const v = make();
  writeFileSync(f, v, { mode: 0o600 });
  return v;
};

let lib, contentUrl;
const blob = async () => (lib ??= await import('@vercel/blob'));

export async function loadRaw(fresh = false) {
  if (!onBlob) return existsSync(FILE) ? JSON.parse(await readFile(FILE, 'utf8')) : null;
  const { head } = await blob();
  try {
    contentUrl ??= (await head('content.json')).url;
    // ?t= menghindari cache CDN saat admin perlu data terbaru; halaman publik memakai URL polos.
    const res = await fetch(fresh ? `${contentUrl}?t=${Date.now()}` : contentUrl);
    return res.ok ? await res.json() : null;
  } catch (e) {
    if (e?.constructor?.name === 'BlobNotFoundError' || /does not exist/.test(e?.message)) return null;
    throw e;
  }
}

export async function saveRaw(obj) {
  const json = JSON.stringify(obj, null, 2);
  if (!onBlob) {
    await writeFile(`${FILE}.tmp`, json);
    return rename(`${FILE}.tmp`, FILE);
  }
  const { put } = await blob();
  // shortcut: CDN Blob menyimpan cache minimal 60 detik, jadi perubahan bisa butuh sampai 1 menit tampil untuk pengunjung.
  contentUrl = (await put('content.json', json, { access: 'public', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60, contentType: 'application/json' })).url;
}

export async function saveImage(buf, name, contentType) {
  if (!onBlob) {
    await writeFile(path.join(UPLOADS, name), buf);
    return `/uploads/${name}`;
  }
  const { put } = await blob();
  return (await put(`uploads/${name}`, buf, { access: 'public', addRandomSuffix: false, contentType })).url;
}
