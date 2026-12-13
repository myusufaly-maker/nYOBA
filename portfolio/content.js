// Satu sumber kebenaran: schema dipakai server (validasi) dan panel admin (membangun form).
// Mau menambah kolom yang bisa diedit? Tambahkan di schema + defaults, lalu tampilkan di view.js.
const t = (k, label, o = {}) => ({ k, label, type: 'text', max: 160, ...o });
const a = (k, label, o = {}) => ({ k, label, type: 'area', max: 600, ...o });
const img = (k, label, o = {}) => ({ k, label, type: 'image', ...o });
const url = (k, label, o = {}) => ({ k, label, type: 'url', max: 300, ...o });
const list = (k, label, item, o = {}) => ({ k, label, type: 'list', item, max: 24, ...o });

export const schema = [
  { id: 'site', label: 'Profil', fields: [
    t('name', 'Nama'),
    t('role', 'Status / jurusan', { help: 'Tampil di kartu identitas di halaman depan.' }),
    t('school', 'Kampus'),
    t('city', 'Kota'),
    t('goal', 'Tujuan karier', { help: 'Satu kata atau frasa pendek, mis. Auditor.' }),
    img('photo', 'Foto diri', { help: 'Opsional. Muncul di kartu identitas. Kosongkan kalau tidak mau memakai foto.' }),
    t('title', 'Judul tab browser', { help: 'Juga dipakai Google sebagai judul hasil pencarian.' }),
    a('description', 'Deskripsi untuk Google', { max: 200 }),
  ] },
  { id: 'hero', label: 'Halaman depan', fields: [
    t('headline', 'Judul besar', { help: 'Pendek lebih kuat, maksimal sekitar 7 kata.' }),
    t('lead', 'Kalimat di bawah judul'),
    t('cta1', 'Tombol utama (menuju karya)', { max: 30 }),
    t('cta2', 'Tombol kedua (menuju kontak)', { max: 30 }),
  ] },
  { id: 'about', label: 'Tentang', fields: [
    a('statement', 'Kalimat utama', { help: 'Satu kalimat yang menggambarkan cara Anda memandang akuntansi.' }),
    list('skills', 'Keahlian', [t('name', 'Keahlian'), t('note', 'Keterangan')]),
  ] },
  { id: 'work', label: 'Karya', fields: [
    t('heading', 'Judul bagian'),
    list('items', 'Karya', [
      t('title', 'Judul'),
      t('kind', 'Jenis (mis. tugas kuliah, proyek tim)'),
      t('year', 'Tahun', { max: 20 }),
      a('summary', 'Ringkasan', { max: 300 }),
      img('image', 'Gambar', { help: 'Cuplikan hasil, slide, atau tampilan aplikasi. Item pertama tampil paling besar.' }),
      url('link', 'Tautan hasil (opsional)', { help: 'Harus diawali https://' }),
    ], { itemLabel: 'karya' }),
  ] },
  { id: 'path', label: 'Pendidikan dan pengalaman', fields: [
    t('heading', 'Judul bagian'),
    list('items', 'Riwayat', [
      t('period', 'Waktu / lama', { max: 40 }),
      t('title', 'Judul'),
      t('place', 'Tempat'),
      a('note', 'Keterangan', { max: 240 }),
    ], { itemLabel: 'riwayat' }),
  ] },
  { id: 'certs', label: 'Sertifikat', fields: [
    t('heading', 'Judul bagian'),
    list('items', 'Sertifikat', [
      t('title', 'Nama sertifikat'),
      t('issuer', 'Penerbit'),
      t('year', 'Tahun', { max: 20 }),
      img('image', 'Foto atau scan sertifikat', { help: 'Opsional. Pastikan tidak ada nomor ID atau data pribadi yang sebaiknya disembunyikan.' }),
    ], { itemLabel: 'sertifikat' }),
  ] },
  { id: 'contact', label: 'Kontak', fields: [
    t('heading', 'Judul bagian'),
    t('note', 'Kalimat pengantar'),
    t('email', 'Email'),
    t('phone', 'Telepon', { help: 'Contoh: 0812 3456 7890' }),
    t('whatsapp', 'Nomor WhatsApp', { help: 'Format internasional tanpa tanda plus, mis. 6281234567890. Kosongkan kalau sama dengan telepon.' }),
    url('linkedin', 'LinkedIn', { help: 'Alamat lengkap profil, diawali https://' }),
    url('instagram', 'Instagram', { help: 'Alamat lengkap profil, diawali https://' }),
  ] },
];

export const defaults = {
  site: {
    name: 'Yusuf',
    role: 'Mahasiswa S1 Akuntansi',
    school: 'Cakrawala University',
    city: 'Jakarta Selatan',
    goal: 'Auditor',
    photo: '',
    title: 'Yusuf, mahasiswa akuntansi Cakrawala University',
    description: 'Portofolio Yusuf, mahasiswa S1 Akuntansi Cakrawala University: analisis laporan keuangan, proyek, pengalaman, dan sertifikat.',
  },
  hero: {
    headline: 'Angka yang membantu memutuskan.',
    lead: 'Mahasiswa Akuntansi Cakrawala University, belajar menuju auditor.',
    cta1: 'Lihat karya',
    cta2: 'Hubungi saya',
  },
  about: {
    statement: 'Bagi saya, akuntansi adalah alat untuk memutuskan, bukan sekadar mencatat.',
    skills: [
      { name: 'Accurate Online', note: 'Bersertifikat melalui IAI Muda' },
      { name: 'Analisis laporan keuangan', note: 'Rasio, perbandingan antarperiode, Du Pont' },
      { name: 'Excel dan Google Sheets', note: 'Merapikan data dan membangun perhitungan' },
      { name: 'Jurnal dan laporan keuangan', note: 'Dasar dari SMK Akuntansi sampai S1' },
    ],
  },
  work: {
    heading: 'Yang sudah saya kerjakan',
    items: [
      { title: 'Analisis Du Pont PT Pertamina', kind: 'Tugas Analisis Laporan Keuangan', year: '2026', summary: 'Membandingkan kinerja PT Pertamina tahun 2025 dengan 2024 memakai metode Du Pont.', image: '', link: '' },
      { title: 'Bank Jago dan Bank Neo Commerce', kind: 'UTS Financial Statement Analysis', year: '2026', summary: 'Analisis laporan keuangan PT Bank Jago Tbk dengan PT Bank Neo Commerce Tbk sebagai pembanding.', image: '', link: '' },
      { title: 'Model bisnis Midtrans', kind: 'UTS Financial Market and FinTech', year: '2026', summary: 'Analisis model bisnis Midtrans sebagai penyedia payment gateway.', image: '', link: '' },
      { title: 'AGREE', kind: 'Proyek tim', year: '', summary: 'Aplikasi marketplace UMKM ramah lingkungan. Mencakup pitch deck, desain UI/UX, konten promosi, dan prototipe.', image: '', link: '' },
    ],
  },
  path: {
    heading: 'Jalan yang saya tempuh',
    items: [
      { period: 'Sedang berjalan', title: 'S1 Akuntansi', place: 'Cakrawala University', note: 'Penerima beasiswa penuh Yayasan Achmad Zaky, tahun akademik 2026/2027.' },
      { period: '6 bulan', title: 'Magang administrasi dan resepsionis', place: 'Fakultas Ekonomi dan Bisnis, Universitas Negeri Jakarta', note: 'Administrasi harian, dengan sebagian tugas keuangan ringan.' },
      { period: '', title: 'Pelatihan Junior Accounting', place: 'PPKD Jakarta Pusat', note: 'Terpilih 20 dari 267 pelamar.' },
      { period: '', title: 'Guru privat bahasa Inggris', place: '', note: 'Mengajar siswa sekolah dasar.' },
      { period: '', title: 'SMK jurusan Akuntansi', place: '', note: '' },
    ],
  },
  certs: {
    heading: 'Kompetensi yang bersertifikat',
    items: [
      { title: 'Sertifikasi Accurate Online', issuer: 'IAI Muda', year: '', image: '' },
      { title: 'Dua sertifikasi kompetensi akuntansi', issuer: 'BNSP', year: '', image: '' },
      { title: 'Pelatihan Junior Accounting', issuer: 'PPKD Jakarta Pusat', year: '', image: '' },
    ],
  },
  contact: {
    heading: 'Mari bicara.',
    note: 'Untuk magang, proyek, atau sekadar bertukar pikiran soal akuntansi.',
    email: '', phone: '', whatsapp: '', linkedin: '', instagram: '',
  },
};

function scalar(f, v) {
  let s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, f.max ?? 160) : '';
  if (f.type === 'image' && !/^(\/uploads\/[a-f0-9]{16}|https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/uploads\/[a-f0-9]{16})\.(jpg|png|webp|gif)$/.test(s)) s = '';
  if (f.type === 'url' && !/^https?:\/\/[^\s<>"']+$/i.test(s)) s = '';
  return s;
}

function clean(fields, src) {
  const out = {};
  for (const f of fields) {
    const v = src?.[f.k];
    out[f.k] = f.type === 'list'
      ? (Array.isArray(v) ? v : []).slice(0, f.max).map((it) => clean(f.item, it))
      : scalar(f, v);
  }
  return out;
}

// Apa pun yang masuk dari luar dipaksa mengikuti schema: kunci asing dibuang, teks dipotong, gambar/URL divalidasi.
export const sanitize = (c) => Object.fromEntries(schema.map((s) => [s.id, clean(s.fields, c?.[s.id])]));
