// The Vitro website: the television in the hero, and the small live demos.
(() => {
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
const D = document.documentElement, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const L = JSON.parse($('#strings').textContent), rtl = D.dir === 'rtl';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
let tint = [.25, .6, .7], mx = 0, my = 0, tx = 0, ty = 0;

/* ---------- the television ---------- */
const tv = $('#tv'), scr = $('#scr'), v = $('#vid'), pv = $('#pvid'), stage = $('#stage');
const lite = matchMedia('(pointer:coarse),(max-width:860px)').matches; // phones and tablets: smaller 30 fps clips, fewer frames for the slow effects
const C = L.ch, src = (c, small) => L.a + 'tv/' + c.f + (small ? '-p' : lite ? '-m' : '') + '.mp4', Q = ['240p', '480p', '720p', 'Full HD'];
let ch = 0, pc = 1, weak = false, cc = false, pip = true, q = 3, seekOff = 0, tok = 0, want = true;
const isFa = D.lang === 'fa', num = n => isFa ? String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(n);
const clock = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, z = x => String(x).padStart(2, '0'); return (h ? h + ':' : '') + z(m) + ':' + z(s % 60); };
const setQ = n => { q = n; $('#q').textContent = Q[n]; tv.dataset.q = n; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const go = () => { want = true; const p = v.play(); p && p.catch(() => { want = false; state(); }); if (pip) { const r = pv.play(); r && r.catch(() => {}); } };
function state() { tv.classList.toggle('paused', v.paused); $('#play').setAttribute('aria-label', v.paused ? L.k.play : L.k.pause); }
let pos = C.map(c => c.at), t0 = 0;
async function tune(n, first) {
  const my = ++tok; pos[ch] = now(); ch = (n + C.length) % C.length; const c = C[ch];
  if (pc === ch) pc = (ch + 1) % C.length;
  tv.classList.add('load'); setQ(0); let p = 0; bump();
  $$('.th').forEach((b, i) => { const on = i % C.length === ch; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const s = $('#chs'), b = $$('.th', s)[ch]; s.scrollTo({ left: b.offsetLeft - s.clientWidth / 2 + b.clientWidth / 2, top: b.offsetTop - s.clientHeight / 2 + b.clientHeight / 2, behavior: 'smooth' });
  $('#cn').textContent = c.n; $('#cd').textContent = c.d; tv.classList.toggle('islive', !!c.live); $('#ld').textContent = c.live ? L.load[0] : L.load[1];
  const tick = setInterval(() => { p = Math.min(p + 3 + Math.random() * 9, 97); $('#pc').textContent = num(Math.round(p)) + (isFa ? '٪' : '%'); $('#ring').style.setProperty('--p', p); }, 60);
  v.poster = L.a + 'tv/' + c.f + '.jpg'; v.src = src(c); v.load(); if (want) go();
  mini();
  await Promise.all([wait(first ? 1100 : 620), Promise.race([new Promise(r => v.addEventListener('loadeddata', r, { once: true })), wait(6000)])]);
  clearInterval(tick); if (my !== tok) return;
  t0 = v.currentTime; tv.classList.remove('load', 'boot'); loops = 0; lastT = 0; state();
  for (let i = 1; i <= (weak ? 1 : 3); i++) { await wait(380); if (my !== tok) return; setQ(i); }
}
function mini() { const c = C[pc]; pv.poster = L.a + 'tv/' + c.f + '-s.jpg'; pv.src = src(c, true); $('#pn').textContent = L.pn; if (pip && want) { const r = pv.play(); r && r.catch(() => {}); } }
let loops = 0, lastT = 0;
const now = () => pos[ch] + loops * (v.duration || 0) + v.currentTime;
v.addEventListener('timeupdate', () => { if (v.currentTime + .4 < lastT) loops++; lastT = v.currentTime; bar(); });
v.addEventListener('play', state); v.addEventListener('pause', state);
const sk = $('#seek');
function bar() { const c = C[ch], x = Math.min(now(), c.len); if (document.activeElement !== sk || !sk.matches(':active')) sk.value = x / c.len * 1000; sk.style.setProperty('--v', sk.value / 10 + '%'); $('#tm').textContent = clock(x) + ' / ' + clock(c.len); sk.setAttribute('aria-valuetext', clock(x)); caps(x); }
sk.addEventListener('input', () => { const c = C[ch]; pos[ch] = sk.value / 1000 * c.len; loops = 0; const d = v.duration || 1; v.currentTime = lastT = pos[ch] % d; pos[ch] -= lastT; bar(); });
let ci = -1; function caps(x) { const s = C[ch].cc, i = Math.floor(x / 4) % s.length; if (i !== ci) { ci = i; $('#cct').textContent = s[i]; } }
let idle; function bump() { tv.classList.remove('idle'); clearTimeout(idle); }
// each picture has its own sound, made by sound.py and timed to it; it is fetched only when someone turns the sound on
let snd = false, ac, gain, node, from = 0, beat; const tape = {};
function hush() { if (node) { const n = node, g = n.g; node = null; g.gain.setTargetAtTime(0, ac.currentTime, .05); n.stop(ac.currentTime + .3); } }
async function tune2() {
  if (!ac || !snd || v.paused || document.hidden || !(v.duration > 1)) return ac && hush(); const f = C[ch].f, len = v.duration;
  if (!tape[f]) { hush(); tape[f] = fetch(L.a + 'tv/' + f + '.m4a').then(r => r.arrayBuffer()).then(b => new Promise((y, n) => ac.decodeAudioData(b, y, n))); tape[f].catch(() => { delete tape[f]; }); }
  let b; try { b = await tape[f]; } catch (e) { return; } if (!snd || v.paused || C[ch].f !== f || v.duration !== len) return hush();
  const end = Math.min(b.duration, len); if (node && node.f === f) { let d = Math.abs((ac.currentTime - from) % end - v.currentTime); d = Math.min(d, end - d); if (d < .09) return; }
  hush(); node = ac.createBufferSource(); node.f = f; node.g = ac.createGain(); node.g.gain.value = 0; node.g.gain.setTargetAtTime(1, ac.currentTime, .05); node.buffer = b; node.loop = true; node.loopEnd = end; node.connect(node.g).connect(gain); const at = v.currentTime % end; from = ac.currentTime - at; node.start(0, at);
}
function sound(on) {
  if (on && !ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); gain = ac.createGain(); gain.gain.value = .8; gain.connect(ac.destination); } catch (e) { return false; } }
  if (ac && on) ac.resume(); snd = on; clearInterval(beat); if (on) beat = setInterval(tune2, 400); tune2(); return on;
}
for (const n of ['pause', 'playing', 'seeked', 'emptied']) v.addEventListener(n, () => { if (ac) tune2(); });
const press = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
const say = m => { const o = $('#toast'); o.textContent = m; o.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => o.classList.remove('on'), 3200); };
const act = {
  play() { if (v.paused) go(); else { want = false; v.pause(); pv.pause(); } }, prev() { tune(ch - 1); }, next() { tune(ch + 1); },
  snd(b) { snd = sound(!snd); press(b, snd); }, cc(b) { cc = !cc; tv.classList.toggle('cc', cc); press(b, cc); },
  async weak(b) { weak = !weak; press(b, weak); const my = tok; if (weak) { say(L.weak[0]); for (const i of [2, 1, 0]) { setQ(i); await wait(600); if (my !== tok || !weak) return; } say(L.weak[1]); } else { say(L.weak[2]); for (const i of [1, 2, 3]) { setQ(i); await wait(500); if (my !== tok || weak) return; } } },
  pip(b) { pip = !pip; tv.classList.toggle('nopip', !pip); press($('#bpip'), pip); if (pip) mini(); else pv.pause(); },
  swap() { const a = pc; pc = ch; tune(a); },
  fs() { const f = document.fullscreenElement || document.webkitFullscreenElement; if (f) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else if (scr.requestFullscreen || scr.webkitRequestFullscreen) { const r = (scr.requestFullscreen || scr.webkitRequestFullscreen).call(scr); r && r.catch && r.catch(() => {}); } else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); }
};
document.addEventListener('click', ev => { const b = ev.target.closest('[data-act]'); if (b) { bump(); act[b.dataset.act](b); } const h = ev.target.closest('.th'); if (h) tune(+h.dataset.i); });
let sx = 0, sy = 0; scr.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
scr.addEventListener('pointerup', e => { if (e.target.closest('button,input')) return; const d = e.clientX - sx; if (Math.abs(d) > 45 && Math.abs(d) > Math.abs(e.clientY - sy)) act[d < 0 ? 'next' : 'prev'](); else if (Math.abs(d) < 8 && Math.abs(e.clientY - sy) < 8) act.play(); });
document.addEventListener('keydown', e => { if (e.target.closest('input,a,button,summary,textarea') && e.key !== 'Escape') return; if (stage.getBoundingClientRect().bottom < 120 || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = { ' ': 'play', k: 'play', n: 'next', p: 'prev', f: 'fs', c: 'cc', ArrowRight: 'next', ArrowLeft: 'prev' }[e.key]; if (k) { e.preventDefault(); act[k]($(`[data-act=${k}]`)); } });

/* ---------- light, tilt and scroll ---------- */
const amb = $('#amb').getContext('2d'), eye = Object.assign(document.createElement('canvas'), { width: 8, height: 5 }).getContext('2d', { willReadFrequently: true }), px = $('#px'), pxc = px.getContext('2d');
let spd = 80, looks = 0, goal = tint.slice();
function light() {
  if (v.readyState < 2) return; amb.drawImage(v, 0, 0, 16, 9); tint = tint.map((x, i) => lerp(x, goal[i], .12));
  if (looks++ % 12) return; // reading pixels back stalls the graphics card, so do it about once a second
  try { eye.drawImage(v, 0, 0, 8, 5); const d = eye.getImageData(0, 0, 8, 5).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const m = Math.max(r, g, b, 1), k = Math.min(1, m / 40 / 110); goal = [r, g, b].map(x => x / m * k); } catch (e) {}
}
function pixel() { if (v.readyState < 2) return; const w = Math.round(14 + Math.pow(spd / 100, 2) * 466), h = Math.round(w * 9 / 16); if (px.width !== w) { px.width = w; px.height = h; } pxc.drawImage(v, 0, 0, w, h); }
const rg = $('#spd'); function spdSet() { spd = +rg.value; rg.style.setProperty('--v', spd + '%'); $('#spq').textContent = Q[spd < 25 ? 0 : spd < 50 ? 1 : spd < 75 ? 2 : 3]; $('#spm').textContent = num((spd / 100 * 9.6 + .4).toFixed(1)) + ' ' + L.mbps; pixel(); }
rg.addEventListener('input', spdSet); spdSet();
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
if (matchMedia('(hover:hover)').matches) $$('.card').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px'); }));
let seen = true, pxSeen = false; const io = new IntersectionObserver(es => es.forEach(e => { if (e.target === stage) { seen = e.isIntersecting; if (want) { if (seen || pxSeen) v.play().catch(() => {}); if (!seen) pv.pause(); else if (pip) pv.play().catch(() => {}); } } else if (e.target === px) { pxSeen = e.isIntersecting; if (pxSeen && want) v.play().catch(() => {}); } if (want && !seen && !pxSeen) v.pause(); }), { threshold: [0, .12], rootMargin: lite ? '4% 0px' : '45% 0px' });
[stage, px].forEach(e => io.observe(e));
// nothing moves in a part of the page that nobody sees
const rest = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('zz', !e.isIntersecting)), { rootMargin: '8% 0px' }); $$('main>*').forEach(e => rest.observe(e));
const shown = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); shown.unobserve(e.target); } }), { threshold: .12 }); $$('.rv').forEach(e => shown.observe(e));
let f = 0, st = performance.now(), sc = 0;
const vh = () => innerHeight || 1, was = {}, css = (n, x) => { if (was[n] !== x) tv.style.setProperty(n, was[n] = x); };
let fl = 0;
function frame(n) {
  if (lite && !still) { if (n - fl < 28) return void requestAnimationFrame(frame); fl = n; }
  f++; const t = still ? 8 : (performance.now() - st) / 1000 + 8; tx = lerp(tx, mx, .06); ty = lerp(ty, my, .06); sc = lerp(sc, scrollY / vh(), .14);
  if (seen) { const k = clamp(sc * 1.15), sway = still ? 0 : Math.sin(t * .5) * 1.2; css('--ry', (tx * 5 + sway).toFixed(2) + 'deg'); css('--rx', (-ty * 3.5 + k * 16).toFixed(2) + 'deg'); css('--ex', k.toFixed(3)); if (f % (lite ? 9 : 4) === 0) light(); }
  if (pxSeen && f % (lite ? 2 : 3) === 0) pixel();
  if (!still) requestAnimationFrame(frame);
}
if (still) { frame(); addEventListener('scroll', frame, { passive: true }); setInterval(light, 400); } else requestAnimationFrame(frame);
want = !still; tune(0, true); press($('#bpip'), true);

/* ---------- downloads and small demos ---------- */
const ua = navigator.userAgent, dev = /Windows/.test(ua) ? 'win' : /Android/.test(ua) ? (/TV|AFT|BRAVIA|Mi ?Box|Shield/i.test(ua) || !/Mobile/.test(ua) && /Large Screen/.test(ua) ? 'tv' : 'phone') : '';
if (dev) $$(`[data-dev=${dev}]`).forEach(b => b.classList.add('mine'));
// the 3D icons turn towards the pointer, and sway by themselves on a phone
$$('.d').forEach(b => b.addEventListener('click', () => { b.classList.remove('got'); void b.offsetWidth; b.classList.add('got'); }));
const dv = $$('.dv').map((e, i) => ({ e, i, f: 2, x: 0, y: 0, s: -1 })); if (dv.length && !still) { let cx = -1, cy = 0; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { cx = e.clientX; cy = e.clientY; } }, { passive: true }); const spot = () => { for (const d of dv) { const r = d.e.getBoundingClientRect(); d.x = r.left + r.width / 2; d.y = r.top + r.height / 2; } }; spot(); addEventListener('scroll', spot, { passive: true }); addEventListener('resize', spot); setTimeout(spot, 1500);
  let tn = 0; const turn = n => { if (n - tn < 30) return void requestAnimationFrame(turn); tn = n; for (const d of dv) { if (d.y < -80 || d.y > innerHeight + 80) continue; const sway = 5 + 3.4 * Math.sin(n / 1500 + d.i * 1.4), to = cx < 0 ? sway : 5 + clamp((cx - d.x) / 260, -1, 1) * 5; d.f += (to - d.f) * .19; const k = Math.round(clamp(d.f, 0, 10)); if (k !== d.s) d.e.style.setProperty('--f', d.s = k); } requestAnimationFrame(turn); }; requestAnimationFrame(turn); }
const say2 = $('#say'); if (say2 && !still) { let i = 0; const type = async () => { for (;;) { const s = L.say[i++ % L.say.length]; for (let k = 1; k <= s[0].length; k++) { say2.textContent = s[0].slice(0, k); await wait(65); } $('#sayr').textContent = s[1]; $('#sayr').classList.add('on'); await wait(2400); $('#sayr').classList.remove('on'); await wait(300); } }; type(); }
fetch('https://raw.githubusercontent.com/mrcaeed/vitro-updates/main/update.json').then(r => r.json()).then(j => { if (/^[\d.]+$/.test(j.versionName)) $$('[data-version]').forEach(e => e.textContent = num(j.versionName)); }).catch(() => {});
})();
