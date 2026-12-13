// Menandai halaman siap animasi; kalau site.js gagal jalan, konten dikembalikan terlihat setelah 3 detik.
document.documentElement.classList.add('js');
setTimeout(() => { if (!window.__reveal) document.documentElement.classList.remove('js'); }, 3000);
