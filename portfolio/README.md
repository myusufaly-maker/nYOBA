# Portofolio Yusuf

Situs portofolio + panel admin. Tanpa dependency, hanya butuh Node 20.11 atau lebih baru.

## Menjalankan

```
ADMIN_PASSWORD="ganti-dengan-password-kuat" npm start
```

Situs: `http://localhost:3000`  Panel admin: `http://localhost:3000/admin`

Tanpa `ADMIN_PASSWORD`, server membuat password acak dan mencetaknya sekali di log.

## Mengedit tanpa kode

Buka `/admin`, masuk, ubah teks atau unggah gambar, lalu klik **Simpan** (atau Ctrl+S). Situs langsung berubah.
Tombol **Unduh cadangan** menyimpan seluruh teks sebagai file JSON.

## Deploy

Aplikasi punya dua mode penyimpanan, dipilih otomatis:

- **Folder** (`DATA_DIR`, bawaan `./data`, di Docker `/data`): untuk VPS, Docker, Railway, Render. Folder ini harus di penyimpanan permanen.
- **Vercel Blob**: aktif sendiri bila variabel `BLOB_READ_WRITE_TOKEN` ada. Dipakai di Vercel.

### Vercel (gratis, paket Hobby)

1. Upload proyek ke GitHub. Di root repo harus ada `package.json`, `vercel.json`, folder `api` dan `public`.
2. Di vercel.com pilih **Add New, Project**, impor repo itu. Framework: **Other**. Build command dan output directory dibiarkan kosong.
3. Buka tab **Storage**, buat **Blob** store, pilih akses **Public**, lalu hubungkan ke project. Ini otomatis menambah `BLOB_READ_WRITE_TOKEN`.
4. Di **Settings, Environment Variables**, tambah `ADMIN_PASSWORD` berisi password admin yang kuat. Lalu **Redeploy**.
5. Buka `alamat-anda.vercel.app/admin`.

Yang perlu diketahui:
- Perubahan dari admin bisa butuh sampai 1 menit untuk tampil ke pengunjung (cache CDN Blob).
- Ukuran unggahan dibatasi sekitar 4 MB oleh Vercel. Panel admin sudah mengecilkan foto otomatis, tapi GIF besar bisa ditolak.
- Paket Hobby Blob gratis dalam batas pemakaian (1 GB simpanan). Cek ketentuan paket Hobby di Vercel untuk penggunaan situs Anda.

### Server sendiri (VPS, Railway, Render, Fly)

- **VPS**: `npm start` di balik Nginx/Caddy, atau pakai Docker.
- **Railway / Render / Fly.io**: deploy dari Dockerfile, pasang volume ke `/data`, isi `ADMIN_PASSWORD`.
- Hosting tanpa disk permanen (mis. Netlify) tidak cocok untuk mode folder.

```
docker build -t portofolio .
docker run -d -p 3000:3000 -v portofolio-data:/data -e ADMIN_PASSWORD=... portofolio
```

Cookie login otomatis `Secure` bila proxy mengirim `X-Forwarded-Proto: https`.

## Menambah kolom baru

Tambahkan di `content.js` (schema dan defaults), tampilkan di `view.js`. Panel admin membaca schema, jadi formnya muncul sendiri.

## Keterbatasan yang diketahui

- Password diganti lewat `ADMIN_PASSWORD`, belum ada menu ganti password.
- Gambar yang diganti atau dihapus tetap tersimpan (folder `data/uploads` atau Blob), tidak dibersihkan otomatis.
- Pembatas gagal login berlaku global (10 per 10 menit), bukan per IP.
- Font dimuat dari Fontshare dan Google Fonts; situs tetap terbaca bila gagal dimuat.

Tes: `npm test`
