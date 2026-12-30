// The remote of the features section: every button switches the television to one live scene.
(() => {
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const sec = $('.fv'); if (!sec) return;
const stg = $('.stg'), S = $$('.sc', sec), N = S.length, K = S.map(s => s.dataset.s);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (n, a, b) => Math.min(b, Math.max(a, n));
let at = -1, auto = !still, seen = false, off = false, due = 0;

// every scene fits its screen, whatever the size
const fit = () => S.forEach(s => { const d = $('.demo', s), t = $('.tt', s), c = getComputedStyle(s), one = c.gridTemplateColumns.split(' ').length < 2; d.style.scale = ''; d.style.marginBlock = ''; const room = s.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) - (one ? t.offsetHeight + parseFloat(c.rowGap) : 0), h = d.offsetHeight, z = Math.min(1, room / h); if (z < 1) { d.style.scale = z.toFixed(3); d.style.marginBlock = -(h * (1 - z) / 2).toFixed(1) + 'px'; } });

const show = (i, by) => {
  i = (i + N) % N; due = performance.now() + 6500; if (off && by) power(); if (i === at) return; at = i;
  S.forEach((s, k) => { s.classList.toggle('on', k === i); s.inert = k !== i; });
  $$('[data-k]', sec).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === K[i]));
  stg.style.setProperty('--h', [195, 262, 160, 28, 285, 212, 235][i]); stg.classList.remove('zp'); void stg.offsetWidth; stg.classList.add('zp');
};
const setAuto = v => { auto = v; due = performance.now() + 6500; $$('.ok', sec).forEach(b => { b.classList.toggle('run', v); b.setAttribute('aria-pressed', v); }); };
const power = () => { off = !off; stg.classList.toggle('off', off); if (off) setAuto(false); };
sec.addEventListener('click', e => {
  const b = e.target.closest('[data-k],[data-go]'); if (!b) return; press(b); const g = b.dataset.go;
  if (g === 'power') return power(); if (g === 'play') { setAuto(!auto); if (auto) show(at + 1, 1); return; }
  setAuto(false); show(g === 'next' ? at + 1 : g === 'prev' ? at - 1 : K.indexOf(b.dataset.k), 1);
});
function press(b) { b.classList.remove('hitb'); void b.offsetWidth; b.classList.add('hitb'); stg.classList.remove('shot'); void stg.offsetWidth; stg.classList.add('shot'); }
stg.addEventListener('pointerdown', e => { if (e.target.closest('.demo')) setAuto(false); });
new IntersectionObserver(r => { seen = r[0].isIntersecting; due = performance.now() + 6500; }, { threshold: .35 }).observe(stg);
setInterval(() => { if (auto && seen && !off && !document.hidden && performance.now() > due) { press($('[data-k=' + K[(at + 1) % N] + ']', sec)); show(at + 1); } }, 300);

/* the remote leans towards the pointer */
if (!still && matchMedia('(hover:hover)').matches) { const rb = $('.rb'); stg.addEventListener('pointermove', e => { const r = rb.getBoundingClientRect(); rb.style.setProperty('--ry', clamp((e.clientX - r.left - r.width / 2) / 60, -9, 9).toFixed(1) + 'deg'); rb.style.setProperty('--rx', clamp((r.top + r.height / 2 - e.clientY) / 60, -6, 6).toFixed(1) + 'deg'); }, { passive: true }); }

show(0); setAuto(auto); fit(); document.fonts?.ready.then(fit); addEventListener('load', fit); let w = 0; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; fit(); } }); w = innerWidth;
})();
