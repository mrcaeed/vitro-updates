// The live scenes of the features: they only move while their scene is the one on the screen.
(() => {
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const cine = $('.stg'); if (!cine) return;
const root = document.documentElement, L = JSON.parse($('#strings').textContent), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const num = n => root.lang === 'fa' ? String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(n), wait = t => new Promise(r => setTimeout(r, t));
const live = k => { const s = $(`.sc[data-s=${k}]`), r = cine.getBoundingClientRect(); return s.classList.contains('on') && r.top < innerHeight && r.bottom > 0 && !document.hidden; };

// voice: the results light up with the answer
const ans = $('#sayr'), hits = $('.hits'); new MutationObserver(() => {
  const on = ans.classList.contains('on'); if (on) { const q = L.say.findIndex(x => x[1] === ans.textContent), set = [['night', 'dusk', 'day'], [, 'desert'], [, 'space']][q] || []; hits.classList.toggle('one', q > 0); $$('img', hits).forEach((m, i) => { if (set[i]) m.src = L.a + 'tv/' + set[i] + '-s.jpg'; }); }
  hits.classList.toggle('on', on);
}).observe(ans, { attributes: true, attributeFilter: ['class'] });

// code: the television shows six digits, the phone types them
const tv = $$('#code b'), ph = $$('#pin b'), keys = $$('.keys i'), ok = $('.pair');
(async () => { if (still) { ph.forEach((b, i) => b.textContent = tv[i].textContent); return; } for (;;) {
  while (!live('code')) await wait(400);
  ok.classList.remove('ok'); ph.forEach(b => b.textContent = ''); const d = tv.map(() => Math.floor(Math.random() * 9) + 1);
  tv.forEach((b, i) => setTimeout(() => { b.textContent = num(d[i]); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }, i * 80)); await wait(1100);
  for (let i = 0; i < 6; i++) { const k = keys[d[i] - 1]; k.classList.add('dn'); ph[i].textContent = num(d[i]); await wait(170); k.classList.remove('dn'); await wait(150); }
  await wait(250); ok.classList.add('ok'); await wait(2600);
} })();

// player: every tool shows what it does on the picture
const tools = $$('.tool'), box = $('.mini'); let ti = 0, held = 0;
const pick = i => { ti = i; box.dataset.t = i; tools.forEach((t, k) => t.setAttribute('aria-pressed', k === i)); };
tools.forEach((t, i) => t.addEventListener('click', () => { held = Date.now(); pick(i); })); pick(0);
// home: the remote's focus walks over the row
const wall = $$('.hm figure'); let wi = 0; const focus = i => { wi = i; wall.forEach((f, k) => f.classList.toggle('fx', k === i)); }; wall.forEach((f, i) => f.addEventListener('pointerenter', () => { held = Date.now(); focus(i); })); focus(0);
// languages: the same menu word in each one
const lg = $$('.lgs button'), word = $('#word'); let li = 0;
const speak = i => { li = i; lg.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); word.lang = lg[i].lang; word.textContent = lg[i].dataset.w; word.classList.remove('hit'); void word.offsetWidth; word.classList.add('hit'); };
lg.forEach((b, i) => b.addEventListener('click', () => { held = Date.now(); speak(i); })); speak(0);
if (!still) setInterval(() => { if (Date.now() - held < 6000) return; if (live('player')) pick((ti + 1) % tools.length); if (live('home')) focus((wi + 1) % wall.length); if (live('lang')) speak((li + 1) % lg.length); }, 1900);
})();
