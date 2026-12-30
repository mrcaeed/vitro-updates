// Questions: a voice assistant that answers word by word.
(() => {
const $$ = (s, e = document) => [...e.querySelectorAll(s)], box = document.querySelector('.wq'); if (!box) return;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, Q = $$('.w1q', box), A = $$('.w1a', box), N = Q.length, bars = $$('.w1v u', box);
let seen = false, i = 0, tm, talk = 0; new IntersectionObserver(x => { seen = x[0].isIntersecting; }, { threshold: .2 }).observe(box);
const later = (f, t) => { clearTimeout(tm); if (still) return; const go = () => { const s = seen; tm = setTimeout(() => s && seen ? f() : go(), s ? t : 400); }; go(); };
let run = 0;
const say = k => {
  i = (k + N) % N; const me = ++run, w = $$('span', A[i]), t = 450 + w.length * 120;
  Q.forEach((b, q) => { b.classList.toggle('on', q === i); b.setAttribute('aria-pressed', q === i); }); A.forEach((a, q) => { a.classList.toggle('on', q === i); a.setAttribute('aria-hidden', q !== i); });
  box.classList.add('talk'); $$('.w1a span', box).forEach(s => s.classList.remove('s'));
  w.forEach((s, q) => still ? s.classList.add('s') : setTimeout(() => me === run && s.classList.add('s'), 450 + q * 120));
  talk = performance.now() + t; later(() => say(i + 1), t + 3600);
};
if (!still) setInterval(() => { if (!seen) return; const on = performance.now() < talk; if (!on) box.classList.remove('talk'); bars.forEach((b, q) => { const c = 1 - Math.abs(q - 20) / 22; b.style.transform = `scaleY(${on ? (.08 + c * (.2 + Math.random() * .75)).toFixed(2) : .07})`; }); }, 130);
Q.forEach((b, k) => b.addEventListener('click', () => say(k))); box.querySelector('.w1m').addEventListener('click', () => say(i + 1)); say(0);
})();
