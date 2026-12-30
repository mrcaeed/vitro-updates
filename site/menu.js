// The top menu of the Vitro site: the logo is a projector. Its light falls on the name of the section you are in,
// passes through the letters, and a press on the logo plays the whole page in one minute.
{
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const nv = $('#nv'), scrim = $('#scrim'), vid = $('#vid'), scr = $('#scr'), A = $$('.v a', nv), B = $('.pl', nv), cv = $('canvas', nv), x = cv.getContext('2d'), lite = matchMedia('(pointer:coarse),(max-width:860px)').matches, HC = lite ? 216 : 280, STEP = lite ? 2 : 1;
cv.style.height = HC + 'px';
const S = A.map(a => [a.hash.slice(1) === 'top' ? '' : a.hash.slice(1), a.textContent]), N = 5, T = 60, rtl = document.documentElement.dir === 'rtl', fixed = nv.dataset.at === undefined ? -1 : +nv.dataset.at; // fixed: a guide page, where the links leave the page
let W = 1, small = false, tops = [0], xs = [], px0 = 0, G = 132, mx = -999, my = -999, R = 1, pulse = -9, hot = 0;
const LY = () => small ? 27 : 37, TOP = () => small ? 52 : 73; // the lamp, and the line of the words
const measure = () => {
  W = document.documentElement.clientWidth; small = W < 861;
  if (fixed < 0) { const m = Math.max(1, document.documentElement.scrollHeight - innerHeight); tops = S.map((s, i) => i ? Math.min(m, $('#' + s[0]).getBoundingClientRect().top + scrollY - (small ? 60 : 84)) : 0); tops.push(m); for (let i = N - 1; i > 0; i--) if (tops[i] >= tops[i + 1]) tops[i] = tops[i + 1] - 60; }
  const c = W / 2; px0 = c; G = small ? W / 5 : Math.min(150, (W - 440) / 4.6); xs = S.map((s, i) => c + G * (i - 2));
  A.forEach((a, i) => { a.style.left = xs[i] + 'px'; a.style.width = Math.min(G, 132) + 'px'; a.style.marginLeft = -Math.min(G, 132) / 2 + 'px'; a.style.top = TOP() + Math.abs(i - 2) * (small ? 3 : 7) + 'px'; });
  R = Math.min(devicePixelRatio || 1, 2); if (cv.width !== Math.round(W * R)) { cv.width = Math.round(W * R); cv.height = HC * R; }
  if (vid) place();
};
const at = () => { if (fixed >= 0) return fixed; const y = clamp(scrollY, 0, tops[N]); let i = N - 1; while (i && y < tops[i] - 2) i--; return i + clamp((y - tops[i]) / (tops[i + 1] - tops[i])); };
const yOf = p => { const i = Math.min(N - 1, Math.floor(p)); return tops[i] + (tops[i + 1] - tops[i]) * (p - i); };
const jump = (y, soft) => scrollTo({ top: y, behavior: soft && !calm ? 'smooth' : 'instant' });
const go = i => { stop(); measure(); jump(tops[i] + (i ? 2 : 0), true); };

/* the page plays by itself for one minute */
let tour = null; const sym = () => { pulse = performance.now() / 1000; B.setAttribute('aria-label', B.title = tour ? B.dataset.stop : B.dataset.play); };
const stop = () => { if (tour) { tour = null; sym(); } };
if (fixed < 0) B.onclick = e => { e.preventDefault(); if (tour) return stop(); measure(); const y = scrollY >= tops[N] - 4 ? 0 : scrollY; jump(y); tour = { y }; sym(); };
for (const n of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(n, e => { if (tour && !(e.target.closest && e.target.closest('.pl'))) stop(); }, { passive: true });

/* pointer */
let down = null, moved = false, skip = 0;
if (fixed < 0) nv.addEventListener('pointerdown', e => { if (e.target.closest('.v a')) { down = e.clientX; moved = false; } });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } if (down === null) return; if (Math.abs(e.clientX - down) > 8) moved = true; if (moved) jump(yOf(clamp((e.clientX - xs[0]) / (xs[4] - xs[0])) * (N - .02))); }, { passive: true });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (down !== null && moved) skip = performance.now(); down = null; });
nv.addEventListener('dragstart', e => e.preventDefault());
if (fixed < 0) nv.addEventListener('click', e => { const g = A.indexOf(e.target.closest('.v a')); if (g < 0) return; e.preventDefault(); if (performance.now() - skip > 90) go(g); });
if (vid) $('#tvb').onclick = () => go(0);
/* the television's picture travels into the menu */
let ride = () => {}, place = ride;
if (vid) {
const mini = document.createElement('div'); mini.id = 'mini'; mini.setAttribute('aria-hidden', 'true'); const mv = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: lite ? 'metadata' : 'auto' }); mini.append(mv); document.body.append(mini);
let box = { x: 0, y: 0, w: 1, h: 1 }, m = 0, shown = false, gone = false, ends = 0, lit = '';
place = () => { const r = scr.getBoundingClientRect(); if (scrollY < innerHeight * .15 || box.w === 1) box = { x: r.left + r.width / 2, y: r.top + r.height / 2 + scrollY, w: r.width, h: r.height }; };
const follow = () => { const s = (vid.getAttribute('src') || '').replace(/(-m)?\.mp4$/, '-p.mp4'); if (s && mv.getAttribute('src') !== s) { mv.poster = s.replace('-p.mp4', '-s.jpg'); mv.src = s; mv.load(); if (shown && !calm) mv.play().catch(() => {}); } };
new MutationObserver(follow).observe(vid, { attributes: true, attributeFilter: ['src'] }); follow();
if (!calm && !lite) setTimeout(() => { if (shown) return; mini.style.opacity = '.001'; mini.style.visibility = 'visible'; mv.play().then(() => setTimeout(() => { if (!shown) { mv.pause(); mini.style.visibility = 'hidden'; } }, 500)).catch(() => {}); }, 1800); // warm up, so the first scroll has no hitch
const near = (a, b) => { try { if (a.readyState && b.readyState && Math.abs(a.currentTime - b.currentTime) > .3) a.currentTime = b.currentTime; } catch (e) {} };
const dock = () => small ? [W / 2, -70, 92] : [W - Math.max(28, W / 2 - 730) - 134, 59, 104];
ride = dt => {
  const a = Math.max(20, box.y - box.h * .28 - 104), b = a + Math.max(180, box.h * .62), goal = clamp((scrollY - a) / (b - a));
  if (goal > 0 && !shown) { shown = true; near(mv, vid); if (!calm) mv.play().catch(() => {}); mini.style.visibility = 'visible'; }
  if (goal < 1 && ends === 1) { ends = 0; near(vid, mv); } if (goal === 1) ends = 1;
  m = calm ? Math.round(goal) : lerp(m, goal, 1 - Math.pow(.00002, dt)); if (Math.abs(m - goal) < .002) m = goal;
  nv.classList.toggle('live', m > .75);
  if (small && m === 1) { if (!gone) { gone = true; mv.pause(); mini.style.visibility = 'hidden'; } return; } // on a phone the picture has flown out of the screen: stop it
  if (gone) { gone = false; if (shown) { mini.style.visibility = 'visible'; if (!calm) mv.play().catch(() => {}); } }
  if (m === 0 && goal === 0) { if (shown) { shown = false; mini.style.visibility = 'hidden'; vid.style.opacity = lit = ''; mv.pause(); } return; }
  const e = m * m * (3 - 2 * m), [tx, ty, tw] = dock(), sc = Math.exp(lerp(Math.log(box.w * .96 / 440), Math.log(tw / 440), e));
  mini.style.transform = `translate3d(${lerp(box.x, tx, e).toFixed(1)}px,${lerp(box.y - scrollY, ty, e).toFixed(1)}px,0) scale(${sc.toFixed(4)})`; mini.style.opacity = (clamp(m * 7) ).toFixed(3); const o = (1 - clamp(m * 5 - .3)).toFixed(2); if (o !== lit) vid.style.opacity = lit = o;
};
}

const glow = ['#5fe9ff', '#7fb2ff', '#b48bff', '#ffffff'].map(k => { const c = document.createElement('canvas'); c.width = c.height = 16; const q = c.getContext('2d'), g = q.createRadialGradient(8, 8, 0, 8, 8, 8); g.addColorStop(0, '#fff'); g.addColorStop(.22, k); g.addColorStop(.5, k + '44'); g.addColorStop(1, k + '00'); q.fillStyle = g; q.fillRect(0, 0, 16, 16); return c; });
const rnd = Math.random;

/* the light */
const words = S.map(s => { const c = document.createElement('canvas'); return { c, w: 0, s: 0 }; }); let ang = null, wk = '';
const motes = Array.from({ length: 90 }, () => ({ a: rnd(), d: rnd(), s: .5 + rnd() * 1.6, p: rnd() * 7 }));
const cut3 = () => { const f = small ? (rtl ? 17 : 14) : rtl ? 23 : 21, key = f + '|' + (document.fonts ? document.fonts.check('800 23px Vazirmatn', 'خانه') : 1); if (wk === key) return; wk = key; words.forEach((o, i) => { const c = o.c, q = c.getContext('2d'); q.font = `800 ${f * 2}px Vazirmatn, system-ui, sans-serif`; o.w = Math.ceil(q.measureText(S[i][1]).width / 2) + 8; o.h = f * 2; c.width = o.w * 2; c.height = o.h * 2; q.font = `800 ${f * 2}px Vazirmatn, system-ui, sans-serif`; q.fillStyle = '#bfe6ff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.direction = rtl ? 'rtl' : 'ltr'; q.fillText(S[i][1], o.w, o.h); o.n = document.createElement('canvas'); o.n.width = c.width; o.n.height = c.height; const m = o.n.getContext('2d'); m.drawImage(c, 0, 0); m.globalCompositeOperation = 'source-atop'; m.fillStyle = '#fff'; m.fillRect(0, 0, c.width, c.height); m.globalCompositeOperation = 'destination-over'; m.shadowColor = 'rgba(3,8,31,.95)'; m.shadowBlur = 9; m.drawImage(c, 0, 0); }); };
function beam(t, dt, u, gr) {
  cut3(); x.setTransform(R, 0, 0, R, 0, 0); x.clearRect(0, 0, W, HC); const lx = px0, ly = LY(), wy = A.map((a, i) => TOP() + 22 + Math.abs(i - 2) * (small ? 3 : 7)); const lo = Math.floor(u), hi = Math.min(4, lo + 1), f = u - lo, TX0 = lerp(xs[lo], xs[hi], f), TY = lerp(wy[lo], wy[hi], f);
  if (ang === null) ang = [lx, TY + 40]; const q = 1 - Math.pow(.0006, dt); ang[0] = lerp(ang[0], TX0, calm ? 1 : q); ang[1] = lerp(ang[1], TY, calm ? 1 : q); const kick = calm ? 0 : Math.exp(-Math.max(0, t - pulse) * 3.2), fl = calm ? 1 : .93 + .5 * kick + .05 * Math.sin(t * 31) * Math.sin(t * 7.3) + .02 * Math.sin(t * 53), th = Math.atan2(ang[1] - ly, ang[0] - lx), dist = Math.hypot(ang[0] - lx, ang[1] - ly), half = Math.atan((small ? 36 : 62) / dist) * gr, len = dist + (small ? 120 : 210);
  x.save(); x.globalCompositeOperation = 'lighter'; x.beginPath(); x.rect(0, 0, W, HC); x.clip();
  const lg = x.createRadialGradient(lx, ly, 6, lx, ly, len); lg.addColorStop(0, `rgba(190,235,255,${.55 * fl})`); lg.addColorStop(.25, `rgba(110,185,255,${.27 * fl})`); lg.addColorStop(.6, `rgba(120,120,255,${.15 * fl})`); lg.addColorStop(1, 'rgba(120,90,255,0)');
  for (let k = 0; k < 7; k++) { const h = half * (1.35 - k * .13); x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx + Math.cos(th - h) * len, ly + Math.sin(th - h) * len); x.lineTo(lx + Math.cos(th + h) * len, ly + Math.sin(th + h) * len); x.closePath(); x.globalAlpha = .24; x.fillStyle = lg; x.fill(); }
  for (let k = 0; k < 9; k++) { const h = half * (Math.sin(t * (.21 + k * .05) + k * 2.3) * .95), w = half * (.03 + .05 * (k % 3)); x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx + Math.cos(th + h - w) * len, ly + Math.sin(th + h - w) * len); x.lineTo(lx + Math.cos(th + h + w) * len, ly + Math.sin(th + h + w) * len); x.closePath(); x.globalAlpha = .30; x.fillStyle = lg; x.fill(); }
  const hk = my >= 50 && my < 130 ? xs.findIndex(v => Math.abs(mx - v) < G / 2) : -1;
  A.forEach((a, i) => { const d = Math.atan2(wy[i] - ly, xs[i] - lx) - th, on = (1 - ss(half * .55, half * 1.25, Math.abs(d))) * (1 - .8 * ss(.5, 1, Math.abs(i - u))), l = Math.max(on, i === hk ? .55 : 0); a.style.setProperty('--on', l.toFixed(2)); const o = words[i];
    if (on > .04) for (let k = 0; k < 116; k += STEP) { const s = 1 + k * 1.45 / dist; x.globalAlpha = k ? on * fl * gr * .08 * STEP * Math.pow(1 - k / 116, 1.6) : on * gr * .5; x.drawImage(o.c, lx + (xs[i] - lx) * s - o.w * s / 2, ly + (wy[i] - ly) * s - o.h * s / 2, o.w * s, o.h * s); } });
  for (const p of motes) { const r = ((p.d + t * .012 * p.s) % 1) * len, aa = th + (p.a * 2 - 1) * half * 1.25 + Math.sin(t * .4 + p.p) * .03, tw = .5 + .5 * Math.sin(t * 1.8 + p.p * 5); x.globalAlpha = clamp((1 - r / len) * tw * .95) * gr; const z = p.s * 3.4; x.drawImage(glow[3], lx + Math.cos(aa) * r - z / 2, ly + Math.sin(aa) * r - z / 2, z, z); }
  x.restore(); words.forEach((o, i) => { x.globalAlpha = .78 + .22 * Math.max(+A[i].style.getPropertyValue('--on'), i === hk ? 1 : 0); x.drawImage(o.n, xs[i] - o.w / 2, wy[i] - o.h / 2, o.w, o.h); }); x.globalAlpha = 1;
  lamp(t, dt, lx, ly, th, fl, gr, kick);
}

/* the logo is the lamp: its play triangle is where the light starts */
const mark = new Image(); mark.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="424" height="352" viewBox="6 16 106 88"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#45f0d6"/><stop offset="1" stop-color="#4f9dff"/></linearGradient><linearGradient id="b" x2=".7" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#dfeaff" stop-opacity=".16"/><stop offset="1" stop-color="#c9b8ff" stop-opacity=".34"/></linearGradient></defs><rect x="10" y="20" width="72" height="72" rx="22" fill="url(#a)"/><path d="M14 44c0-14 8-20 18-20h28c10 0 17 5 18 14-22-8-46-5-64 6z" fill="#fff" fill-opacity=".38"/><rect x="36" y="28" width="72" height="72" rx="22" fill="url(#b)" stroke="#fff" stroke-opacity=".85" stroke-width="2.2"/></svg>'); mark.decode().then(() => nv.classList.add('lit')).catch(() => {});
const shape = (k, run) => { x.beginPath(); if (run) { for (const d of [-1, 1]) x.roundRect(d * 9 - 4 + 1, -15, 8, 30, 3); } else { x.lineJoin = 'round'; x.moveTo(-9 * k, -14 * k); x.lineTo(13 * k, 0); x.lineTo(-9 * k, 14 * k); x.closePath(); } };
let sq = 0, tilt = 0;
function lamp(t, dt, lx, ly, th, fl, gr, kick) {
  hot = lerp(hot, my >= 0 && my < 72 && Math.abs(mx - lx) < 48 ? 1 : 0, .16); tilt = lerp(tilt, (Math.PI / 2 - th) * -.16, .12); sq = lerp(sq, kick, .3);
  const w = (small ? 54 : 76) * (1 + hot * .07 + sq * .05), k = w / 106, breathe = calm ? 1 : .9 + .1 * Math.sin(t * 1.6);
  x.globalCompositeOperation = 'lighter'; const hr = (small ? 72 : 112) * (1 + sq * .25), hg = x.createRadialGradient(lx, ly, 6, lx, ly, hr); hg.addColorStop(0, `rgba(120,215,255,${.62 * fl * breathe})`); hg.addColorStop(.45, 'rgba(95,120,255,.2)'); hg.addColorStop(1, 'rgba(110,80,255,0)'); x.globalAlpha = gr; x.fillStyle = hg; x.fillRect(lx - hr, 0, hr * 2, ly + hr);
  if (kick > .02) for (const d of [0, .12]) { const a = clamp((t - pulse - d) * 1.4); if (a > 0 && a < 1) { x.globalAlpha = (1 - a) * .55; x.beginPath(); x.arc(lx, ly, w * .5 + a * (small ? 60 : 110), 0, 7); x.lineWidth = 1.6; x.strokeStyle = '#9fe4ff'; x.stroke(); } }
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  x.save(); x.translate(lx, ly); x.rotate(tilt); if (mark.complete && mark.naturalWidth) x.drawImage(mark, -66 * k, -48 * k, 106 * k, 88 * k); // the triangle of the logo sits exactly on the lamp
  x.scale(k, k); x.globalCompositeOperation = 'lighter'; const c = x.createRadialGradient(0, 0, 1, 0, 0, 40); c.addColorStop(0, `rgba(205,244,255,${.95 * fl})`); c.addColorStop(.4, `rgba(110,190,255,${.42 * fl})`); c.addColorStop(1, 'rgba(110,130,255,0)'); x.fillStyle = c; x.fillRect(-40, -40, 80, 80);
  x.globalCompositeOperation = 'source-over'; shape(1, !!tour); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 6; if (!tour) x.stroke(); x.fill(); x.restore();
}

const lng = $('.lng', nv); addEventListener('pointerdown', e => { if (!lng.contains(e.target)) lng.open = false; }); addEventListener('keydown', e => { if (e.key === 'Escape') lng.open = false; }); lng.querySelector('[aria-current]').onclick = e => { e.preventDefault(); lng.open = false; };
let drawn = 0, rolled = 0; addEventListener('scroll', () => { rolled = performance.now(); }, { passive: true }); addEventListener('resize', () => { drawn = 0; });
let pos = 0, last = 0, born = performance.now(), cur = -1, lit3 = -1, shade = -1, vel = 0, sv = 0;
addEventListener('vitro-dark', () => born = 1e12); addEventListener('vitro-lit', () => { born = performance.now() + 900; });
new ResizeObserver(measure).observe(document.body); measure(); pos = at(); setTimeout(measure, 2500);
const rest = p => { const i = Math.min(N - 1, Math.floor(p)); return i + (i < N - 1 ? ss(.62, 1, p - i) : 0); };
function frame(n) {
  const dt = clamp((n - last) / 1000, 0, .05), t = n / 1000; last = n;
  if (tour) { const i = Math.min(N - 1, Math.floor(at())); tour.y += (tops[i + 1] - tops[i]) * dt / (T / N); jump(tour.y); if (tour.y >= tops[N] - 1) stop(); }
  const p = at(), o = pos; pos = calm ? p : lerp(pos, p, 1 - Math.pow(.0008, dt)); if (Math.abs(p - pos) < .0004) pos = p; vel = dt ? (pos - o) / dt : 0; sv = lerp(sv, clamp(vel, -1.2, 1.2), .08);
  const u = rest(pos), gr = calm ? 1 : 1 - Math.pow(1 - clamp((n - born) / 1500), 3), i = Math.round(u); if (i !== cur) { cur = i; A.forEach((a, k) => { a.classList.toggle('on', k === i); k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); }
  if (cur >= 0 && i !== lit3) { lit3 = i; pulse = t; }
  // full speed only while something moves; the resting light needs far fewer frames
  const busy = Math.abs(vel) > .02 || t - pulse < 1.3 || gr < 1 || my >= 0 && my < 150 || n - rolled < 300, gap = busy ? (lite ? 33 : 0) : lite ? 50 : 33;
  if (n - drawn >= gap - 5) { beam(t, clamp((n - drawn) / 1000, 0, .08), u, gr); drawn = n; }
  ride(dt);
  const sh = clamp(scrollY / 160).toFixed(2); if (sh !== shade) scrim.style.opacity = shade = sh;
  if (!document.hidden || calm) requestAnimationFrame(frame); else document.addEventListener('visibilitychange', () => requestAnimationFrame(n => { last = n; frame(n); }), { once: true });
}
requestAnimationFrame(n => { last = n; frame(n); });
}
