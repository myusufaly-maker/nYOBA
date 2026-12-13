// Panel admin: seluruh form dibangun dari schema yang dikirim server, jadi menambah kolom cukup di content.js.
const $ = (s) => document.querySelector(s);
const state = { content: null, schema: null, tab: 0, dirty: false };

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...kids.flat().filter((x) => x != null));
  return n;
};

async function api(url, opt = {}) {
  const res = await fetch(url, { ...opt, headers: { 'X-Admin': '1', ...opt.headers } });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && url !== '/api/login') show('login');
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan.');
  return data;
}

function say(text, error = false) {
  const s = $('#status');
  s.textContent = text;
  s.classList.toggle('is-error', error);
}
function dirty(v = true) {
  state.dirty = v;
  $('#save').disabled = !v;
  if (v) say('Ada perubahan yang belum disimpan.');
}
function show(which) {
  $('#login').hidden = which !== 'login';
  $('#app').hidden = which !== 'app';
  if (which === 'login') $('#pw').focus();
}

// Gambar dikecilkan di browser (maks 1600px, JPEG) sebelum diunggah supaya situs tetap ringan.
async function shrink(file) {
  if (file.type === 'image/gif') return file;
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Gambar tidak bisa dibaca.'))), 'image/jpeg', 0.86));
}

function imageField(f, obj, id) {
  const slot = el('div', { class: 'img' });
  const draw = () => {
    slot.replaceChildren();
    const input = el('input', { type: 'file', accept: 'image/*', class: 'visually-hidden-input', id, tabindex: '-1', 'aria-hidden': 'true',
      onchange: async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        say('Mengunggah gambar…');
        try {
          const blob = await shrink(file);
          const { url } = await api('/api/upload', { method: 'POST', body: blob, headers: { 'Content-Type': 'application/octet-stream' } });
          obj[f.k] = url;
          dirty();
          draw();
        } catch (err) { say(err.message, true); }
      } });
    slot.append(
      obj[f.k] ? el('img', { class: 'img__preview', src: obj[f.k], alt: `Pratinjau ${f.label}` }) : el('div', { class: 'img__empty' }, 'Belum ada gambar'),
      input,
      el('button', { type: 'button', class: 'btn btn--card btn--small', onclick: () => input.click() }, obj[f.k] ? 'Ganti gambar' : 'Pilih gambar'),
      obj[f.k] ? el('button', { type: 'button', class: 'btn btn--card btn--small', onclick: () => { obj[f.k] = ''; dirty(); draw(); } }, 'Hapus') : null,
    );
  };
  draw();
  return slot;
}

let uid = 0;
function field(f, obj) {
  const id = `f${++uid}`;
  const help = f.help ? el('p', { class: 'help', id: `${id}-h` }, f.help) : null;
  let control;
  if (f.type === 'list') return listField(f, obj);
  if (f.type === 'image') control = imageField(f, obj, id);
  else {
    const common = { id, maxlength: f.max, 'aria-describedby': help ? `${id}-h` : false, oninput: (e) => { obj[f.k] = e.target.value; dirty(); } };
    control = f.type === 'area' ? el('textarea', common) : el('input', { ...common, type: f.type === 'url' ? 'url' : 'text', autocomplete: 'off', inputmode: f.type === 'url' ? 'url' : false });
    control.value = obj[f.k] ?? '';
  }
  return el('div', { class: 'field' }, el('label', { for: id }, f.label), help, control);
}

function listField(f, obj) {
  const wrap = el('fieldset', { class: 'field' }, el('legend', {}, f.label));
  const list = el('div', { class: 'list' });
  const name = f.itemLabel || 'item';
  const move = (i, d) => { const a = obj[f.k]; [a[i], a[i + d]] = [a[i + d], a[i]]; dirty(); draw(); };
  const draw = () => {
    list.replaceChildren(...obj[f.k].map((it, i, a) => el('div', { class: 'item' },
      el('div', { class: 'item__bar' },
        el('strong', {}, `${name[0].toUpperCase() + name.slice(1)} ${i + 1}`),
        el('button', { type: 'button', class: 'btn btn--card btn--small', disabled: i === 0, 'aria-label': `Naikkan ${name} ${i + 1}`, onclick: () => move(i, -1) }, 'Naik'),
        el('button', { type: 'button', class: 'btn btn--card btn--small', disabled: i === a.length - 1, 'aria-label': `Turunkan ${name} ${i + 1}`, onclick: () => move(i, 1) }, 'Turun'),
        el('button', { type: 'button', class: 'btn btn--card btn--small', onclick: () => { if (confirm(`Hapus ${name} ${i + 1}?`)) { a.splice(i, 1); dirty(); draw(); } } }, 'Hapus')),
      ...f.item.map((sub) => field(sub, it)))));
    add.disabled = obj[f.k].length >= f.max;
  };
  const add = el('button', { type: 'button', class: 'btn btn--card', onclick: () => { obj[f.k].push(Object.fromEntries(f.item.map((s) => [s.k, '']))); dirty(); draw(); list.lastElementChild.querySelector('input,textarea')?.focus(); } }, `Tambah ${name}`);
  draw();
  wrap.append(list, add);
  return wrap;
}

function renderTabs() {
  $('#tabs').replaceChildren(...state.schema.map((s, i) => el('button', { type: 'button', 'aria-current': i === state.tab, onclick: () => { state.tab = i; renderTabs(); renderPanel(); } }, s.label)));
}
function renderPanel() {
  const s = state.schema[state.tab];
  $('#panel').replaceChildren(el('h2', {}, s.label), ...s.fields.map((f) => field(f, state.content[s.id])));
}

async function load() {
  const { content, schema } = await api('/api/content');
  Object.assign(state, { content, schema, dirty: false });
  $('#save').disabled = true;
  say('');
  show('app');
  renderTabs();
  renderPanel();
}

async function save() {
  $('#save').disabled = true;
  say('Menyimpan…');
  try {
    const { content } = await api('/api/content', { method: 'PUT', body: JSON.stringify(state.content), headers: { 'Content-Type': 'application/json' } });
    state.content = content;
    dirty(false);
    say('Tersimpan. Situs sudah diperbarui.');
    renderPanel();
  } catch (e) { say(e.message, true); $('#save').disabled = false; }
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#login-msg').textContent = '';
  try {
    await api('/api/login', { method: 'POST', body: JSON.stringify({ password: $('#pw').value }), headers: { 'Content-Type': 'application/json' } });
    $('#pw').value = '';
    await load();
  } catch (err) { $('#login-msg').textContent = err.message; }
});
$('#save').addEventListener('click', save);
$('#logout').addEventListener('click', async () => { await api('/api/logout', { method: 'POST' }); location.reload(); });
$('#backup').addEventListener('click', () => {
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(state.content, null, 2)], { type: 'application/json' })), download: `cadangan-portofolio-${new Date().toISOString().slice(0, 10)}.json` });
  a.click();
  URL.revokeObjectURL(a.href);
});
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); if (state.dirty) save(); } });
addEventListener('beforeunload', (e) => { if (state.dirty) e.preventDefault(); });

load().catch(() => show('login'));
