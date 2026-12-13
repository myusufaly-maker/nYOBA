// Merender halaman publik di server dari content.json. Semua teks di-escape.
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const meta = (...p) => p.filter(Boolean).join(', ');
const host = (u) => u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
const isMail = (s) => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(s);

// Gambar selalu punya sheet kertas di bawahnya: kalau file hilang, site.js membuang <img> dan sheet muncul lagi.
const thumb = (cls, slot, src, alt, w, h) => `<figure class="thumb ${cls}"${src ? ` data-slot="${esc(slot)}" data-alt="${esc(alt)}"` : ''}>${src ? `<img src="${esc(src)}" alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy" decoding="async">` : ''}<div class="sheet" aria-hidden="true"></div></figure>`;

function work(w) {
  const [lead, ...rest] = w.items;
  const alt = (i) => `Cuplikan ${i.title}`;
  const link = (i) => (i.link ? `<a class="link" href="${esc(i.link)}" target="_blank" rel="noopener noreferrer">Buka hasil</a>` : '');
  const leadHtml = lead ? `<article class="case" data-reveal>${thumb('thumb--lead', 'karya-1', lead.image, alt(lead), 1280, 960)}<div class="case__text"><p class="meta">${esc(meta(lead.kind, lead.year))}</p><h3 class="case__title">${esc(lead.title)}</h3><p>${esc(lead.summary)}</p>${link(lead)}</div></article>` : '';
  const rows = rest.map((i, n) => `<li class="item" data-reveal><p class="meta">${esc(meta(i.kind, i.year))}</p><div class="item__text"><h3>${esc(i.title)}</h3><p>${esc(i.summary)}</p>${link(i)}</div>${thumb('thumb--row', `karya-${n + 2}`, i.image, alt(i), 640, 480)}</li>`).join('');
  return `<section class="sec" id="karya" aria-labelledby="h-karya"><div class="container"><h2 id="h-karya" class="sec__head" data-reveal>${esc(w.heading)}</h2>${leadHtml}${rows ? `<ul class="items">${rows}</ul>` : ''}</div></section>`;
}

function path(p) {
  const rows = p.items.map((i) => `<li class="row" data-reveal><p class="row__when">${esc(i.period)}</p><div><h3>${esc(i.title)}</h3>${i.place ? `<p class="muted">${esc(i.place)}</p>` : ''}</div><p class="row__note">${esc(i.note)}</p></li>`).join('');
  return `<section class="sec band" id="perjalanan" aria-labelledby="h-path"><div class="container"><h2 id="h-path" class="sec__head" data-reveal>${esc(p.heading)}</h2><ol class="rows">${rows}</ol></div></section>`;
}

function certs(c) {
  const cards = c.items.map((i, n) => `<li class="cert stock" data-reveal>${i.image ? `<figure class="thumb thumb--cert" data-slot="sertifikat-${n + 1}" data-alt="${esc(i.title)}"><img src="${esc(i.image)}" alt="${esc(i.title)}" width="640" height="480" loading="lazy" decoding="async"><div class="sheet" aria-hidden="true"></div></figure>` : ''}<h3>${esc(i.title)}</h3><p>${esc(meta(i.issuer, i.year))}</p></li>`).join('');
  return `<section class="sec board" id="sertifikat" aria-labelledby="h-cert"><div class="container"><h2 id="h-cert" class="sec__head" data-reveal>${esc(c.heading)}</h2><ul class="certs">${cards}</ul></div></section>`;
}

function contact(k) {
  const wa = ((k.whatsapp || k.phone).replace(/\D/g, '')).replace(/^0/, '62');
  const rows = [
    k.email && ['Email', k.email, isMail(k.email) ? `mailto:${k.email}` : ''],
    k.phone && ['Telepon', k.phone, `tel:${k.phone.replace(/[^\d+]/g, '')}`],
    wa.length >= 8 && ['WhatsApp', 'Kirim pesan', `https://wa.me/${wa}`],
    k.linkedin && ['LinkedIn', host(k.linkedin), k.linkedin],
    k.instagram && ['Instagram', host(k.instagram), k.instagram],
  ].filter(Boolean).map(([l, v, h]) => `<li><span class="muted">${l}</span>${h ? `<a href="${esc(h)}"${h.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(v)}</a>` : `<span>${esc(v)}</span>`}</li>`).join('');
  const body = rows ? `<ul class="contact" data-reveal>${rows}</ul>` : '<p class="fill">Email dan telepon tampil di sini setelah diisi lewat panel admin.</p>';
  return `<section class="sec" id="kontak" aria-labelledby="h-kontak"><div class="container close"><div data-reveal><h2 id="h-kontak" class="close__head">${esc(k.heading)}</h2><p class="lead">${esc(k.note)}</p></div>${body}</div></section>`;
}

export function render(c) {
  const { site: s, hero: h, about: a, work: w, path: p, certs: ce, contact: k } = c;
  const skills = a.skills.map((i) => `<div class="row" data-reveal><dt>${esc(i.name)}</dt><dd>${esc(i.note)}</dd></div>`).join('');
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(s.title)}</title>
<meta name="description" content="${esc(s.description)}">
<meta property="og:title" content="${esc(s.title)}">
<meta property="og:description" content="${esc(s.description)}">
<meta property="og:type" content="website">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
<script src="/boot.js"></script>
</head>
<body id="top">
<a class="skip" href="#main">Lewati ke isi</a>
<svg class="defs" width="0" height="0" aria-hidden="true" focusable="false"><filter id="press" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.15" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter></svg>
<div class="desk">
<header class="nav"><div class="container nav__bar">
<nav class="nav__links" aria-label="Utama"><a href="#karya">Karya</a><a href="#perjalanan">Perjalanan</a><a href="#sertifikat">Sertifikat</a></nav>
<a class="nav__mark" href="#top" aria-label="${esc(s.name)}, ke atas">${esc(s.name)}</a>
<a class="btn btn--card nav__cta" href="#kontak">Kontak</a>
</div></header>
<section class="hero" aria-labelledby="h-hero"><div class="container decor-layer" aria-hidden="true"><div class="decor calc stock" data-reveal="drop"><div class="calc__screen">0</div><div class="calc__keys"><i>7</i><i>8</i><i>9</i><i>÷</i><i>4</i><i>5</i><i>6</i><i>×</i><i>1</i><i>2</i><i>3</i><i>−</i><i>0</i><i>.</i><i>=</i><i>+</i></div></div><div class="decor neraca stock" data-reveal="drop"><p class="neraca__title">Neraca</p><div class="neraca__cols"><div><b>Aset</b><i></i><i></i><i></i><i></i></div><div><b>Liabilitas</b><i></i><i></i><b>Ekuitas</b><i></i></div></div><p class="neraca__eq">Aset = Liabilitas + Ekuitas</p></div><div class="decor pencil" data-reveal="drop"></div></div><div class="container hero__grid">
<aside class="idcard stock" aria-label="Identitas" data-reveal="drop">${s.photo ? `<figure class="thumb idcard__photo" data-slot="foto" data-alt="Foto ${esc(s.name)}"><img src="${esc(s.photo)}" alt="Foto ${esc(s.name)}" width="480" height="600" decoding="async"><div class="sheet" aria-hidden="true"></div></figure>` : ''}<p class="idcard__name">${esc(s.name)}</p><p>${esc(s.role)}</p><p>${esc(s.school)}</p><p class="muted">${esc(s.city)}</p></aside>
<div class="hero__text"><h1 id="h-hero" data-reveal>${esc(h.headline)}</h1><p class="lead" data-reveal>${esc(h.lead)}</p><div class="actions" data-reveal><a class="btn btn--ink" href="#karya">${esc(h.cta1)}</a><a class="btn btn--card" href="#kontak">${esc(h.cta2)}</a></div></div>
${s.goal ? `<aside class="goalcard stock" aria-label="Tujuan" data-reveal="drop"><p class="muted">Tujuan saya</p><p class="pressed">${esc(s.goal)}</p></aside>` : ''}
</div></section>
</div>
<main id="main">
<section class="sec" id="tentang" aria-labelledby="h-about"><div class="container"><h2 id="h-about" class="visually-hidden">Tentang</h2><p class="statement" data-reveal>${esc(a.statement)}</p><dl class="rows rows--skills">${skills}</dl></div></section>
${work(w)}
${path(p)}
${certs(ce)}
${contact(k)}
</main>
<footer class="foot"><div class="container"><p class="foot__mark">${esc(s.name)}</p><nav class="foot__links" aria-label="Footer"><a href="#karya">Karya</a><a href="#perjalanan">Perjalanan</a><a href="#sertifikat">Sertifikat</a><a href="#kontak">Kontak</a></nav><p class="muted">${new Date().getFullYear()} ${esc(s.name)}, ${esc(s.school)}.</p></div></footer>
<script src="/site.js" defer></script>
</body>
</html>`;
}
