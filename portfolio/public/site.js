// Gambar yang filenya hilang dibuang supaya kertas pengganti di bawahnya terlihat lagi.
document.querySelectorAll('[data-slot] img').forEach((i) => {
  if (i.complete && !i.naturalWidth) i.remove();
  else i.addEventListener('error', () => i.remove(), { once: true });
});

// Munculkan elemen sekali saat masuk layar.
window.__reveal = true;
// base.css mematikan semua transisi saat reduced motion; kelas ini mengecualikan reveal supaya tetap fade halus.
document.querySelectorAll('[data-reveal], .case .thumb, .case__text, .pressed').forEach((e) => e.classList.add('keep-motion'));
const items = document.querySelectorAll('[data-reveal]');
if (!('IntersectionObserver' in window)) items.forEach((e) => e.classList.add('is-in'));
else {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  items.forEach((e) => io.observe(e));
}
