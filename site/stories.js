// The guides as stories: three cards, one step at a time.
(() => {
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const box = $('.qg'); if (!box) return;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, G = [...new Set($$('[data-g]', box).map(e => e.dataset.g))];
let seen = false, i = 0, tm; new IntersectionObserver(x => { seen = x[0].isIntersecting; box.classList.toggle('see', seen); }, { threshold: .15 }).observe(box);
const show = k => { i = (k + G.length) % G.length; $$('[data-g]', box).forEach(e => e.classList.toggle('on', e.dataset.g === G[i])); };
const later = (f, t) => { clearTimeout(tm); if (still) return; const go = () => { const s = seen; tm = setTimeout(() => s && seen ? f() : go(), s ? t : 400); }; go(); };

const C = $$('.q4c', box); let p = 0;
const step = () => { const c = C[i]; $$('.q4p', c).forEach((e, k) => e.classList.toggle('on', k === p)); $$('.q4b i', c).forEach((e, k) => { e.className = k < p ? 'was' : k === p ? 'now' : ''; }); const o = $('.q4o', c); if (seen && !still) { o.classList.remove('hop'); void o.offsetWidth; o.classList.add('hop'); } later(() => { p < $$('.q4p', c).length - 1 ? (p++, step()) : open(i + 1); }, 6000); };
// The cards sit on a ring: pos is the card in front, any fraction is somewhere on the way to the next one.
const N = C.length, mod = k => ((k % N) + N) % N; let pos = 0, goal = 0, raf = 0, drag = null, moved = false;
const place = () => C.forEach((c, q) => { let d = mod(q - pos); if (d > N / 2) d -= N; const a = Math.abs(d), g = Math.sign(d), b = Math.max(0, a - 1);
  c.style.setProperty('--p', (g * (a <= 1 ? Math.sin(a * Math.PI / 2) : Math.cos(b * Math.PI))).toFixed(4)); c.style.setProperty('--z', (-190 * Math.min(a, 1) - 520 * b).toFixed(1)); c.style.setProperty('--r', (-24 * g * Math.min(a, 1) * (1 - 2 * b)).toFixed(2)); c.style.zIndex = Math.round(30 - a * 10); });
const turn = () => { if (raf) return; if (still) { pos = goal; return place(); } let l = performance.now(); const f = t => { const k = Math.min(.05, Math.max(0, t - l) / 1000); l = t; if (drag && moved) { raf = 0; return; } pos += (goal - pos) * (1 - Math.exp(-k * 8.5)); if (Math.abs(goal - pos) < .0008) { pos = goal; raf = 0; } else raf = requestAnimationFrame(f); place(); }; raf = requestAnimationFrame(f); };
const open = k => { let d = mod(k - goal); if (d > N / 2) d -= N; goal += d; show(mod(k)); C.forEach((c, q) => { c.classList.remove('l', 'c', 'r'); c.classList.add('crl'[mod(q - i)]); if (q !== i) { $$('.q4p', c).forEach((e, z) => e.classList.toggle('on', !z)); c.style.setProperty('--x', 0); c.style.setProperty('--y', 0); } }); turn(); p = 0; step(); };
// swipe with a finger or drag with the mouse; the ring follows and stops at the next card
box.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary) return; moved = false; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: pos, w: parseFloat(getComputedStyle(box).getPropertyValue('--w')) || 300, lx: e.clientX, lt: e.timeStamp, v: 0 }; });
addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x; if (!moved) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return; moved = true; clearTimeout(tm); drag.x = e.clientX; drag.from = pos; box.classList.add('drag'); try { box.setPointerCapture(drag.id); } catch {} }
  const dt = e.timeStamp - drag.lt; if (dt > 0) { drag.v = .6 * drag.v + .4 * (e.clientX - drag.lx) / dt; drag.lx = e.clientX; drag.lt = e.timeStamp; } pos = drag.from - (e.clientX - drag.x) / drag.w; place(); });
const drop = e => { if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; box.classList.remove('drag'); if (!moved) return; const v = e.type === 'pointerup' && e.timeStamp - g.lt < 90 ? g.v : 0, off = pos - goal; let t = Math.round(pos); if (Math.abs(v) > .25) t = v < 0 ? Math.ceil(pos) : Math.floor(pos); else if (Math.abs(off) > .22 && t === goal) t = goal + Math.sign(off);
  setTimeout(() => { moved = false; }, 60); if (t === goal) { turn(); step(); } else { goal = t; open(t); } };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop); box.addEventListener('dragstart', e => e.preventDefault());
box.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopImmediatePropagation(); moved = false; } }, true);
C.forEach((c, q) => c.addEventListener('click', e => { if (e.target.closest('a')) return; if (q !== i) return open(q); const r = c.getBoundingClientRect(), fwd = (e.clientX < r.left + r.width / 2) === (document.documentElement.dir === 'rtl'), M = $$('.q4p', c).length;
  if (fwd) p < M - 1 ? (p++, step()) : open(i + 1); else if (p) { p--; step(); } else open(i - 1); })); place(); open(0);
// the front card leans towards the pointer
if (matchMedia('(hover:hover)').matches && !still) C.forEach(c => { let f = 0, x, y; c.addEventListener('pointermove', e => { if (moved || !c.classList.contains('c')) return; x = e.clientX; y = e.clientY; f = f || requestAnimationFrame(() => { f = 0; const r = box.getBoundingClientRect(); c.style.setProperty('--x', ((x - r.left - r.width / 2) / 182).toFixed(2)); c.style.setProperty('--y', ((y - r.top) / 325 - 1).toFixed(2)); }); }); c.addEventListener('pointerleave', () => { c.style.setProperty('--x', 0); c.style.setProperty('--y', 0); }); });
})();
