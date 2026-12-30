// The Vitro website: glass ribbons (WebGL), the television in the hero, and the small live demos.
(() => {
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
const D = document.documentElement, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const L = JSON.parse($('#strings').textContent), rtl = D.dir === 'rtl';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
let tint = [.25, .6, .7], mx = 0, my = 0, tx = 0, ty = 0;

/* ---------- glass ribbons ---------- */
function ribbons(cv) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p; };
  const U = (p, ...n) => Object.fromEntries(n.map(x => [x, gl.getUniformLocation(p, x)]));
  const bg = pr('attribute vec2 a;varying vec2 p;void main(){p=a;gl_Position=vec4(a,0.,1.);}', `precision highp float;varying vec2 p;uniform float t,h,asp;uniform vec3 c;
    float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(fract(sin(i*91.7)*437.5),fract(sin((i+1.)*91.7)*437.5),f);}
    void main(){vec2 q=vec2(p.x*asp,p.y);vec3 k=mix(vec3(.012,.018,.055),vec3(.022,.05,.13),smoothstep(1.,-.6,p.y));
    k+=vec3(.03,.13,.2)*exp(-1.6*length(q-vec2(-.7*asp,.5)))+vec3(.13,.06,.26)*exp(-1.5*length(q-vec2(.75*asp,.15)))+c*.2*exp(-2.2*length(q-vec2(0.,h+.45)));
    float f=smoothstep(h,h-.03,p.y),d=clamp((h-p.y)/1.,0.,1.);
    float s=n(q.x*7.+sin(t*.13)*.6)*n(q.x*19.-t*.05+4.)*1.5;
    vec3 r=mix(vec3(.08,.55,.68),vec3(.44,.2,.85),smoothstep(-.3,.5,sin(q.x*2.1+t*.07)));
    k=mix(k,k*.45+r*s*.5*exp(-d*3.2)+c*.3*exp(-d*4.)*exp(-q.x*q.x*.9),f);
    k+=vec3(.2,.5,.75)*.35*exp(-abs(p.y-h)*90.)*exp(-q.x*q.x*.5);
    k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/200.;gl_FragColor=vec4(k,1.);}`);
  const rb = pr(`attribute vec2 a;uniform float t,m,fl,asp;uniform vec4 r,s;uniform vec2 cam;varying vec3 N,P;varying vec2 q;
    vec3 at(float u,float v){float w=u*4.8;float T=t*.16*r.z;
      vec3 c=vec3(w,r.x+s.x*sin(w*.42*s.y+r.y+T)+.35*sin(w*.9+T*1.7+r.y*2.),r.w+1.5*sin(w*.36+r.y*1.7-T*.8));
      float g=r.y+w*.5*s.z+.9*sin(w*.55+T*1.2+r.y);return c+v*s.w*vec3(.25*sin(g),cos(g),sin(g));}
    void main(){float u=a.x,v=a.y;vec3 p=at(u,v),du=at(u+.01,v)-p,dv=at(u,v+.05)-p;N=normalize(cross(du,dv));q=vec2(u,v);
      if(m>.5){p.y=2.*fl-p.y;N.y=-N.y;}p.xy-=cam;P=p;float z=7.2-p.z;gl_Position=vec4(p.x*1.9/asp,p.y*1.9,z*.5-.5,z);}`,
    `precision highp float;varying vec3 N,P;varying vec2 q;uniform float m,t,o;uniform vec3 c;uniform vec4 r;
    void main(){vec3 V=normalize(vec3(0.,0.,7.2)-P),n=normalize(N);if(dot(n,V)<0.)n=-n;float d=dot(n,V),f=pow(1.-d,2.2);
      float e=abs(q.y)*2.,ed=smoothstep(.965,.995,e)+.35*smoothstep(.8,1.,e);
      vec3 cy=vec3(.2,.86,1.),vi=vec3(.62,.36,1.),bl=vec3(.2,.42,1.);float k=.5+.5*sin(q.x*3.4+r.y*2.3+n.y*2.2+t*.1);
      vec3 col=mix(cy,vi,smoothstep(.25,.8,k));col=mix(col,bl,.35*(1.-f));
      float s1=pow(max(dot(n,normalize(V+vec3(-.6,.9,.5))),0.),46.),s2=pow(max(dot(n,normalize(V+vec3(.9,-.3,.4))),0.),24.);
      float a=.07+.62*f+.1*smoothstep(.1,1.,e)+.8*ed*(.35+.65*k);
      vec3 x=col*a+vec3(.8,.95,1.)*s1*.75+vi*s2*.4+c*.12*f;float fade=smoothstep(1.,.72,abs(q.x))*o;
      if(m>.5)fade*=.32*smoothstep(-5.,-1.2,P.y);gl_FragColor=vec4(x*fade,clamp(a*.5,0.,.5)*fade);}`);
  const ub = U(bg, 't', 'h', 'asp', 'c'), ur = U(rb, 't', 'm', 'fl', 'asp', 'r', 's', 'cam', 'c', 'o');
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const A = [], nu = 150, nv = 10;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u = i / nu * 2 - 1, U1 = (i + 1) / nu * 2 - 1, v = j / nv - .5, V1 = (j + 1) / nv - .5; A.push(u, v, U1, v, u, V1, u, V1, U1, v, U1, V1); }
  const mesh = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(A), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  // height, phase, speed, depth / wave size, wave rate, twist, width, opacity
  const R = [[1.7, .3, 1, -1.6, .9, 1, .9, 2.1, 1], [.5, 2.4, .8, -2.6, 1.2, .8, -.7, 2.6, .75], [2.3, 4.1, 1.2, -3.4, .8, 1.3, 1.1, 1.7, .7], [-1.5, 5.2, .9, -.6, .5, .9, .6, 1.3, .8], [-.4, 1.2, 1.1, -3.8, 1.5, .7, -1, 2.3, .6]];
  let q = innerWidth < 700 ? 1.25 : 1.4, W, H;
  const size = () => { const d = Math.min(devicePixelRatio || 1, q, Math.sqrt(1.6e6 / Math.max(1, cv.clientWidth * cv.clientHeight))); W = cv.width = Math.round(cv.clientWidth * d); H = cv.height = Math.round(cv.clientHeight * d); };
  addEventListener('resize', size); size();
  let slow = 0, last = 0;
  return (t, sc) => {
    const n = performance.now(); if (last && n - last > 30) slow++; else slow = Math.max(0, slow - 2); last = n;
    if (slow > 45 && q > .7) { q *= .8; slow = 0; size(); }
    const asp = W / H, h = -.52 + sc * .5; gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
    gl.useProgram(bg); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(ub.t, t); gl.uniform1f(ub.h, h); gl.uniform1f(ub.asp, asp); gl.uniform3fv(ub.c, tint); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(rb); gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(ur.t, t + sc * 6); gl.uniform1f(ur.asp, asp); gl.uniform1f(ur.fl, -2.05); gl.uniform2f(ur.cam, tx * .25, -sc * 1.4 - ty * .15); gl.uniform3fv(ur.c, tint);
    for (const m of [1, 0]) for (const r of R) { gl.uniform1f(ur.m, m); gl.uniform4f(ur.r, r[0], r[1], r[2], r[3]); gl.uniform4f(ur.s, r[4], r[5], r[6], r[7]); gl.uniform1f(ur.o, r[8] * (1 - .55 * clamp(sc * 2.2 - .5))); gl.drawArrays(gl.TRIANGLES, 0, A.length / 2); }
  };
}

/* ---------- the television ---------- */
const tv = $('#tv'), scr = $('#scr'), v = $('#vid'), pv = $('#pvid'), stage = $('#stage');
const C = L.ch, src = c => L.a + 'tv/' + c.f + '.mp4', Q = ['240p', '480p', '720p', 'Full HD'];
let ch = 0, pc = 1, weak = false, cc = false, pip = true, q = 3, seekOff = 0, tok = 0, want = true;
const num = n => rtl ? String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(n);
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
  const tick = setInterval(() => { p = Math.min(p + 3 + Math.random() * 9, 97); $('#pc').textContent = num(Math.round(p)) + (rtl ? '٪' : '%'); $('#ring').style.setProperty('--p', p); }, 60);
  v.poster = L.a + 'tv/' + c.f + '.jpg'; v.src = src(c); v.load(); if (want) go();
  mini();
  await Promise.all([wait(first ? 1100 : 620), Promise.race([new Promise(r => v.addEventListener('loadeddata', r, { once: true })), wait(6000)])]);
  clearInterval(tick); if (my !== tok) return;
  t0 = v.currentTime; tv.classList.remove('load', 'boot'); loops = 0; lastT = 0; state();
  for (let i = 1; i <= (weak ? 1 : 3); i++) { await wait(380); if (my !== tok) return; setQ(i); }
}
function mini() { const c = C[pc]; pv.poster = L.a + 'tv/' + c.f + '-s.jpg'; pv.src = src({ f: c.f + '-p' }); $('#pn').textContent = c.n; if (pip && want) { const r = pv.play(); r && r.catch(() => {}); } }
let loops = 0, lastT = 0;
const now = () => pos[ch] + loops * (v.duration || 0) + v.currentTime;
v.addEventListener('timeupdate', () => { if (v.currentTime + .4 < lastT) loops++; lastT = v.currentTime; bar(); });
v.addEventListener('play', state); v.addEventListener('pause', state);
const sk = $('#seek');
function bar() { const c = C[ch], x = Math.min(now(), c.len); if (document.activeElement !== sk || !sk.matches(':active')) sk.value = x / c.len * 1000; sk.style.setProperty('--v', sk.value / 10 + '%'); $('#tm').textContent = clock(x) + ' / ' + clock(c.len); sk.setAttribute('aria-valuetext', clock(x)); caps(x); }
sk.addEventListener('input', () => { const c = C[ch]; pos[ch] = sk.value / 1000 * c.len; loops = 0; const d = v.duration || 1; v.currentTime = lastT = pos[ch] % d; pos[ch] -= lastT; bar(); });
let ci = -1; function caps(x) { const s = C[ch].cc, i = Math.floor(x / 4) % s.length; if (i !== ci) { ci = i; $('#cct').textContent = s[i]; } }
let idle; function bump() { tv.classList.remove('idle'); clearTimeout(idle); }
let ac, gain; // crowd sound is made on the spot: the clips themselves are silent
function sound(on) {
  if (on && !ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
    const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = (l + .03 * (Math.random() * 2 - 1)) / 1.03; d[i] = l * 5 * (1 - Math.min(1, Math.max(0, i - n + 4000) / 4000) * .6); }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), w = ac.createOscillator(), wg = ac.createGain(); gain = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .5; w.frequency.value = .17; wg.gain.value = 260; w.connect(wg).connect(f.frequency); gain.gain.value = 0; s.connect(f).connect(gain).connect(ac.destination); s.start(); w.start(); }
  if (ac) { ac.resume(); gain.gain.setTargetAtTime(on ? .55 : 0, ac.currentTime, .25); } return on;
}
let snd = false; const press = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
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
const amb = $('#amb').getContext('2d'), eye = Object.assign(document.createElement('canvas'), { width: 8, height: 5 }).getContext('2d', { willReadFrequently: true }), ref = $('#ref').getContext('2d'), px = $('#px'), pxc = px.getContext('2d');
let spd = 80, looks = 0, goal = tint.slice();
function light() {
  if (v.readyState < 2) return; amb.drawImage(v, 0, 0, 16, 9); ref.drawImage(v, 0, 0, 96, 54); tint = tint.map((x, i) => lerp(x, goal[i], .12));
  if (looks++ % 12) return; // reading pixels back stalls the graphics card, so do it about once a second
  try { eye.drawImage(v, 0, 0, 8, 5); const d = eye.getImageData(0, 0, 8, 5).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const m = Math.max(r, g, b, 1), k = Math.min(1, m / 40 / 110); goal = [r, g, b].map(x => x / m * k); } catch (e) {}
}
function pixel() { if (v.readyState < 2) return; const w = Math.round(14 + Math.pow(spd / 100, 2) * 466), h = Math.round(w * 9 / 16); if (px.width !== w) { px.width = w; px.height = h; } pxc.drawImage(v, 0, 0, w, h); }
const rg = $('#spd'); function spdSet() { spd = +rg.value; rg.style.setProperty('--v', spd + '%'); $('#spq').textContent = Q[spd < 25 ? 0 : spd < 50 ? 1 : spd < 75 ? 2 : 3]; $('#spm').textContent = num((spd / 100 * 9.6 + .4).toFixed(1)) + ' ' + L.mbps; pixel(); }
rg.addEventListener('input', spdSet); spdSet();
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
if (matchMedia('(hover:hover)').matches) $$('.card').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px'); }));
let seen = true, pxSeen = false; const io = new IntersectionObserver(es => es.forEach(e => { if (e.target === stage) { seen = e.isIntersecting; if (want) { if (seen || pxSeen) v.play().catch(() => {}); if (!seen) pv.pause(); else if (pip) pv.play().catch(() => {}); } } else if (e.target === px) { pxSeen = e.isIntersecting; if (pxSeen && want) v.play().catch(() => {}); } if (want && !seen && !pxSeen) v.pause(); }), { threshold: [0, .12], rootMargin: '45% 0px' });
[stage, px].forEach(e => io.observe(e));
const shown = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); shown.unobserve(e.target); } }), { threshold: .12 }); $$('.rv').forEach(e => shown.observe(e));
const draw = ribbons($('#gl')); if (!draw) D.classList.add('nogl');
let f = 0, st = performance.now(), sc = 0;
const vh = () => innerHeight || 1, was = {}, css = (n, x) => { if (was[n] !== x) tv.style.setProperty(n, was[n] = x); };
function frame() {
  f++; const t = still ? 8 : (performance.now() - st) / 1000 + 8; tx = lerp(tx, mx, .06); ty = lerp(ty, my, .06); sc = lerp(sc, scrollY / vh(), .14);
  if (seen) { const k = clamp(sc * 1.15), sway = still ? 0 : Math.sin(t * .5) * 1.2; css('--ry', (tx * 5 + sway).toFixed(2) + 'deg'); css('--rx', (-ty * 3.5 + k * 16).toFixed(2) + 'deg'); css('--ex', k.toFixed(3)); if (f % 4 === 0) light(); }
  if (pxSeen && f % 3 === 0) pixel();
  if (draw && !document.hidden) draw(t, Math.min(sc, 3) * .45);
  if (!still) requestAnimationFrame(frame);
}
if (still) { frame(); addEventListener('scroll', frame, { passive: true }); setInterval(light, 400); } else requestAnimationFrame(frame);
want = !still; tune(0, true); press($('#bpip'), true);

/* ---------- downloads and small demos ---------- */
const ua = navigator.userAgent, dev = /Windows/.test(ua) ? 'win' : /Android/.test(ua) ? (/TV|AFT|BRAVIA|Mi ?Box|Shield/i.test(ua) || !/Mobile/.test(ua) && /Large Screen/.test(ua) ? 'tv' : 'phone') : '';
if (dev) $$(`[data-dev=${dev}]`).forEach(b => b.classList.add('mine'));
const say2 = $('#say'); if (say2 && !still) { let i = 0; const type = async () => { for (;;) { const s = L.say[i++ % L.say.length]; for (let k = 1; k <= s[0].length; k++) { say2.textContent = s[0].slice(0, k); await wait(65); } $('#sayr').textContent = s[1]; $('#sayr').classList.add('on'); await wait(2400); $('#sayr').classList.remove('on'); await wait(300); } }; type(); }
const code = $$('#code b'); if (!still) setInterval(() => code.forEach((b, i) => setTimeout(() => { b.textContent = num(Math.floor(Math.random() * 10)); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }, i * 110)), 3600);
fetch('https://raw.githubusercontent.com/mrcaeed/vitro-updates/main/update.json').then(r => r.json()).then(j => { if (/^[\d.]+$/.test(j.versionName)) $$('[data-version]').forEach(e => e.textContent = num(j.versionName)); }).catch(() => {});
})();
