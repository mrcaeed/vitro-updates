// The guides as stories: three cards, one step at a time.
(() => {
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const box = $('.qg'); if (!box) return;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, G = [...new Set($$('[data-g]', box).map(e => e.dataset.g))];
let seen = false, i = 0, tm; new IntersectionObserver(x => { seen = x[0].isIntersecting; box.classList.toggle('see', seen); }, { threshold: .15 }).observe(box);
const show = k => { i = (k + G.length) % G.length; $$('[data-g]', box).forEach(e => e.classList.toggle('on', e.dataset.g === G[i])); };
const later = (f, t) => { clearTimeout(tm); if (still) return; const go = () => { const s = seen; tm = setTimeout(() => s && seen ? f() : go(), s ? t : 400); }; go(); };

const C = $$('.q4c', box); let p = 0;
const step = () => { const c = C[i]; $$('.q4p', c).forEach((e, k) => e.classList.toggle('on', k === p)); $$('.q4b i', c).forEach((e, k) => { e.className = k < p ? 'was' : k === p ? 'now' : ''; }); later(() => { p < $$('.q4p', c).length - 1 ? (p++, step()) : open(i + 1); }, 6000); };
const open = k => { show(k); C.forEach((c, q) => { c.classList.remove('l', 'c', 'r'); c.classList.add('crl'[(q - i + 3) % 3]); if (q !== i) $$('.q4p', c).forEach((e, z) => e.classList.toggle('on', !z)); }); p = 0; step(); };
C.forEach((c, q) => c.addEventListener('click', e => { if (e.target.closest('a')) return; if (q !== i) return open(q); const r = c.getBoundingClientRect(), fwd = (e.clientX < r.left + r.width / 2) === (document.documentElement.dir === 'rtl'), N = $$('.q4p', c).length;
  if (fwd) p < N - 1 ? (p++, step()) : open(i + 1); else if (p) { p--; step(); } else open(i - 1); })); open(0);
})();
