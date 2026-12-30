// The install section: a glass orb starts the download, the devices circle it. The visitor's own device comes first.
(() => {
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const box = $('.inst'); if (!box) return;
const D = ['tv', 'phone', 'win'], still = matchMedia('(prefers-reduced-motion:reduce)').matches, ua = navigator.userAgent;
const mine = /Windows/.test(ua) ? 'win' : /Android/.test(ua) ? (/TV|AFT|BRAVIA|Mi ?Box|Shield/i.test(ua) ? 'tv' : 'phone') : 'tv';
let seen = false; new IntersectionObserver(x => { seen = x[0].isIntersecting; }, { threshold: .1 }).observe(box);
// the 3D icons turn while they are on the screen
const ix = $$('.ix', box); let last = 0;
const turn = t => { if (seen && !still && t - last > 60) { last = t; ix.forEach((e, i) => { const f = Math.round(5 + 4.4 * Math.sin(t / 1300 + i * .9)); if (e._f !== f) { e._f = f; e.style.setProperty('--f', f); } }); } requestAnimationFrame(turn); }; requestAnimationFrame(turn);
const show = d => $$('[data-d]', box).forEach(e => e.classList.toggle('on', e.dataset.d === d));

const sat = $$('.sat', box), uni = $('.uni', box), orb = $('.iorb', box), ring = $('.go2', box); let a = 0, to = 0;
const pick = d => { show(d); const i = D.indexOf(d), w = -i * 2 * Math.PI / 3; to = w + Math.round((a - w) / (2 * Math.PI)) * 2 * Math.PI; };
sat.forEach(s => s.addEventListener('click', () => pick(s.dataset.d)));
const fr = t => { if (seen) { a += (to - a) * .07; const small = innerWidth < 861, W = small ? Math.min(uni.clientWidth / 2 - 50, 150) : Math.min(uni.clientWidth / 2 - 70, 320), H = small ? 150 : 205;
  sat.forEach((s, i) => { const q = Math.PI / 2 + a + i * 2 * Math.PI / 3 + (still ? 0 : Math.sin(t / 2600) * .07), z = Math.sin(q); s.style.transform = `translate(${(Math.cos(q) * W).toFixed(1)}px,${(z * H).toFixed(1)}px) scale(${(.86 + z * .14).toFixed(3)})`; s.style.zIndex = z > 0 ? 6 : 2; }); } requestAnimationFrame(fr); };
pick(mine); a = to; requestAnimationFrame(fr);
$$('.ob', box).forEach(o => o.addEventListener('click', () => { orb.classList.add('fill'); ring.style.strokeDashoffset = 0; setTimeout(() => { orb.classList.remove('fill'); ring.style.strokeDashoffset = 597; }, 2600); }));
})();
