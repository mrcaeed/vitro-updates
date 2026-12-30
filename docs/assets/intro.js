// The opening: the logo warms up like a projector lamp while the page loads, then flies to the menu and throws the site onto the screen.
// Runs once per visit. A press, a key or a scroll skips the wait.
{
const D = document.documentElement;
const play = () => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, io = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, out = k => 1 - Math.pow(1 - k, 3);
  const cv = Object.assign(document.createElement('canvas'), { id: 'intro' }); cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); const x = cv.getContext('2d');
  let W, H, R; const size = () => { W = D.clientWidth; H = innerHeight; R = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(W * R); cv.height = Math.round(H * R); cv.style.width = W + 'px'; }; size(); addEventListener('resize', size);
  const back = new Image(), front = new Image(), svg = s => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="848" height="704" viewBox="6 16 106 88"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#45f0d6"/><stop offset="1" stop-color="#4f9dff"/></linearGradient><linearGradient id="b" x2=".7" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#dfeaff" stop-opacity=".16"/><stop offset="1" stop-color="#c9b8ff" stop-opacity=".34"/></linearGradient></defs>' + s + '</svg>');
  back.src = svg('<rect x="10" y="20" width="72" height="72" rx="22" fill="url(#a)"/><path d="M14 44c0-14 8-20 18-20h28c10 0 17 5 18 14-22-8-46-5-64 6z" fill="#fff" fill-opacity=".38"/>');
  front.src = svg('<rect x="36" y="28" width="72" height="72" rx="22" fill="url(#b)" stroke="#fff" stroke-opacity=".85" stroke-width="1.8"/>');
  // how much of the page is really here
  let fonts = 0, all = document.readyState === 'complete' ? 1 : 0; document.fonts.ready.then(() => fonts = 1); addEventListener('load', () => all = 1); const vid = document.querySelector('#vid'), here = () => .12 + .28 * fonts + .25 * all + .35 * (!vid || vid.readyState > 2 ? 1 : 0);
  const dust = Array.from({ length: W < 861 ? 60 : 130 }, () => ({ a: Math.random() * 6.283, d: Math.random(), s: .4 + Math.random(), p: Math.random() * 6.283 })), rays = Array.from({ length: 22 }, (_, i) => ({ a: i / 22 * 6.283 + Math.random() * .2, w: .015 + Math.random() * .05, v: (Math.random() - .5) * .25, p: Math.random() * 6 }));
  const wedge = (cx, cy, a, h, r) => { x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r, a - h, a + h); x.closePath(); };
  let t0 = 0, last = 0, p = 0, off = 0, skip = false; const go = () => { skip = true; }; const EV = ['pointerdown', 'keydown', 'wheel', 'touchmove']; for (const n of EV) addEventListener(n, go, { passive: true });
  const FLY = .85, OPEN = 1.15, AT = .38; // seconds: the flight, the light opening, and when in the flight it opens
  const end = () => { cv.remove(); removeEventListener('resize', size); for (const n of EV) removeEventListener(n, go); };
  const frame = n => {
    if (!t0) { t0 = last = n; D.classList.remove('intro'); dispatchEvent(new Event('vitro-dark')); }
    const t = (n - t0) / 1000, dt = Math.min(.05, (n - last) / 1000); last = n; const small = W < 861, room = t > 3.4 || skip ? 1 : here(); p = Math.min(room, p + dt * (skip ? 6 : .78)); if (!off && p >= 1 && t > (skip ? .1 : 1.3)) { off = t; dispatchEvent(new Event('vitro-lit')); }
    const f = off ? io(clamp((t - off) / FLY)) : 0, o = off ? clamp((t - off - AT) / OPEN) : 0, S0 = small ? 138 : 208, S1 = small ? 54 : 76, sz = lerp(S0, S1, f), k = sz / 106, cx = W / 2, cy = lerp(H * .46, small ? 27 : 37, f);
    const strike = t < .16 ? 0 : t < .22 ? .8 : t < .3 ? .1 : t < .36 ? .9 : t < .47 ? .25 : 1, warm = strike * (.45 + .55 * p) * (.96 + .04 * Math.sin(t * 40)), far = Math.hypot(W, H), hit = off ? Math.exp(-(t - off) * 4) : 0;
    x.setTransform(R, 0, 0, R, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, W, H); x.fillStyle = '#03040f'; x.fillRect(0, 0, W, H);
    // the room catches a little light
    x.globalCompositeOperation = 'lighter'; const rm = x.createRadialGradient(cx, cy, 0, cx, cy, far * .55); rm.addColorStop(0, `rgba(44,96,230,${.42 * warm})`); rm.addColorStop(.35, `rgba(62,44,170,${.2 * warm})`); rm.addColorStop(1, 'rgba(20,10,60,0)'); x.fillStyle = rm; x.fillRect(0, 0, W, H);
    const q = (1 - f) * warm, len = Math.min(far * .5, 620) * (.55 + .45 * p + hit * .4); if (q > .01) { const g = x.createRadialGradient(cx, cy, 20, cx, cy, len); g.addColorStop(0, 'rgba(170,228,255,.5)'); g.addColorStop(.4, 'rgba(105,130,255,.16)'); g.addColorStop(1, 'rgba(120,90,255,0)'); x.fillStyle = g; for (const r of rays) { x.globalAlpha = q * (.35 + .3 * Math.sin(t * 1.3 + r.p)); wedge(cx, cy, r.a + t * r.v, r.w * (1 + hit * 2), len); x.fill(); } }
    x.fillStyle = '#d8f1ff'; for (const d of dust) { const r = ((d.d + t * .05 * d.s + hit * .02) % 1) * len, z = d.s * (small ? 1.3 : 1.7); x.globalAlpha = q * (1 - r / len) * (.45 + .45 * Math.sin(t * 2 + d.p)); x.fillRect(cx + Math.cos(d.a + t * .03) * r, cy + Math.sin(d.a + t * .03) * r, z, z); }
    // the reel: sixty ticks fill as the page arrives
    const Rr = sz * .86 * (1 + f * .5 + hit * .1); if (f < .6) { x.globalAlpha = (1 - f / .6) * clamp(t * 3); x.lineCap = 'round'; for (let i = 0; i < 60; i++) { const a = -Math.PI / 2 + i / 60 * 6.2832, on = clamp(p * 60 - i), l = i % 5 ? 7 : 12; x.beginPath(); x.moveTo(cx + Math.cos(a) * Rr, cy + Math.sin(a) * Rr); x.lineTo(cx + Math.cos(a) * (Rr + l), cy + Math.sin(a) * (Rr + l)); x.lineWidth = on ? 2.6 : 1.4; x.strokeStyle = on ? `hsl(${190 + i * 1.15},100%,${74}%)` : 'rgba(150,175,235,.28)'; x.stroke(); }
      const a = -Math.PI / 2 + p * 6.2832, hx = cx + Math.cos(a) * (Rr + 6), hy = cy + Math.sin(a) * (Rr + 6), hg = x.createRadialGradient(hx, hy, 0, hx, hy, 26); hg.addColorStop(0, 'rgba(235,250,255,.95)'); hg.addColorStop(.25, 'rgba(120,215,255,.5)'); hg.addColorStop(1, 'rgba(90,120,255,0)'); x.fillStyle = hg; x.fillRect(hx - 26, hy - 26, 52, 52);
      // the name fills with light
      const fs = small ? 21 : 27, wy = cy + Rr + (small ? 52 : 66); x.font = `800 ${fs}px Vazirmatn, sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'left'; x.direction = 'ltr'; const gap = fs * .42, ws = [...'VITRO'].map(c => x.measureText(c).width), tw = ws.reduce((s, w) => s + w, 0) + gap * 4; let px = cx - tw / 2; [...'VITRO'].forEach((c, i) => { const on = clamp(p * 5.6 - i), al = x.globalAlpha; x.fillStyle = '#eaf5ff'; x.globalAlpha = al * (.14 + .86 * on); x.fillText(c, px, wy); x.globalAlpha = al; px += ws[i] + gap; }); }
    // the light opens and the site is on the screen
    if (o > 0) { const h = Math.pow(o, 1.7) * 3.3, A = Math.PI / 2; x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; for (let i = 0; i < 6; i++) { x.globalAlpha = i === 5 ? 1 : .24; wedge(cx, cy, A, Math.min(Math.PI, h * (1.12 - i * .035)), far * 1.2); x.fill(); } if (o > .92) { x.globalAlpha = (o - .92) / .08; x.fillRect(0, 0, W, H); }
      x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(cx, cy, 10, cx, cy, far); g.addColorStop(0, 'rgba(205,240,255,.75)'); g.addColorStop(.35, 'rgba(110,160,255,.32)'); g.addColorStop(1, 'rgba(120,90,255,.05)'); x.fillStyle = g; x.globalAlpha = Math.pow(1 - o, 1.4) * .8; wedge(cx, cy, A, Math.min(Math.PI, h), far * 1.2); x.fill();
      for (const r of rays) { const a = A + (r.p / 3 - 1) * h * .98 + r.v * o; x.globalAlpha = (1 - o) * .5; wedge(cx, cy, a, r.w * (.5 + h * .5), far * 1.2); x.fill(); } for (const s of [-1, 1]) if (h < Math.PI) { x.globalAlpha = (1 - o) * .9; wedge(cx, cy, A + s * h, .012 + h * .01, far * 1.2); x.fill(); } }
    // the logo, two sheets of glass that close as it warms
    const apart = (1 - out(clamp(t / .9))) * 34, fade = clamp(t * 4) * (off ? 1 - clamp((o - .86) / .14) : 1); x.globalCompositeOperation = 'source-over'; x.save(); x.translate(cx, cy); x.scale(k * (1 + hit * .1), k * (1 + hit * .1)); x.globalAlpha = fade * (.35 + .65 * strike); if (back.complete && back.naturalWidth) x.drawImage(back, -66 - apart, -48 - apart * .3, 106, 88); if (front.complete && front.naturalWidth) x.drawImage(front, -66 + apart, -48 + apart * .3, 106, 88);
    x.globalCompositeOperation = 'lighter'; const L = 40 + hit * 60 + p * 14, lg = x.createRadialGradient(0, 0, 1, 0, 0, L); lg.addColorStop(0, `rgba(215,246,255,${.95 * warm})`); lg.addColorStop(.4, `rgba(110,190,255,${.42 * warm})`); lg.addColorStop(1, 'rgba(110,130,255,0)'); x.globalAlpha = fade; x.fillStyle = lg; x.fillRect(-L, -L, L * 2, L * 2);
    x.globalCompositeOperation = 'source-over'; x.beginPath(); x.lineJoin = 'round'; x.moveTo(-9, -14); x.lineTo(13, 0); x.lineTo(-9, 14); x.closePath(); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 6; x.globalAlpha = fade * (.3 + .7 * strike); x.stroke(); x.fill(); x.restore();
    if (off && t - off > AT + OPEN) return end(); requestAnimationFrame(frame);
  }; requestAnimationFrame(frame);
};
window.vitroIntro = play; if (D.classList.contains('intro')) play();
}
