// The television at the top of the Vitro website. Texts come from build.py through #strings.
{
  const $ = s => document.querySelector(s), T = JSON.parse($('#strings').textContent), rtl = document.documentElement.lang === 'fa';
  const fa = n => rtl ? String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(n);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, PIC = T.pic;
  const use = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  // Everything pauses, and the keyboard goes back to scrolling, once the television is scrolled away.
  const near = () => !document.hidden && scrollY < innerHeight * .6;
  // Scenes: file, and the part a narrow screen pans across. Their order is the order in depth.jpg.
  const S = [['football', .50, .64], ['volleyball', .40, .54], ['desert', .46, .76], ['dead', .37, .57], ['dragon', .27, .62], ['space', .34, .70]].map(([id, a, b], i) => ({ id, pan: [a, b], k: T.shows[i]?.[1], t: T.shows[i]?.[0] }));
  const I={up:"m6 14 6-6 6 6",down:"m6 10 6 6 6-6",left:"m14 6-6 6 6 6",right:"m10 6 6 6-6 6",power:"M12 4v8M7 6.800a7.500 7.500 0 1 0 10 0"};const ar=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" d="${I[k]}"/></svg>`;
  const key = (k, c = '', txt) => `<button type="button" data-k="${k}" class="${c}" aria-label="${T.keys[k] || T.ch[k[1] - 1]}">${txt ?? (I[k] ? ar(k) : { ok: 'OK', next: use('i-next'), play: use('i-play'), home: use('i-home') }[k])}</button>`;
  $('#six').innerHTML = [1, 2, 3, 4, 5, 6].map(i => key('n' + i, '', fa(i))).join('');
  $('#rm').innerHTML = `${key('power')}${key('home')}<div class="pad">${key('up', 'u')}${key('down', 'd')}${key('left', 'l')}${key('right', 'r')}${key('ok', 'ok')}</div>${key('play')}${key('next')}`;
  const program = (gl, frag) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, frag]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    const u = {}; return new Proxy(u, { get: (_, n) => n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)) });
  };
  const texture = (gl, unit, src) => {
    gl.activeTexture(gl.TEXTURE0 + unit); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    return t;
  };
  const CAMERA = `uniform sampler2D dep;
float dz(vec2 q,float id){q=clamp(q,.01,.99);return texture2D(dep,vec2((mod(id,3.)+q.x)/3.,(floor(id/3.)+q.y)/2.)).r;}
vec2 cov(vec2 p,float as,float fx,float zoom){float s=as>1.7778?as/1.7778:1.;p/=s*zoom;float hw=min(as/1.7778,1.)*.5/zoom;fx=clamp(fx,hw,1.-hw);return vec2(fx+p.x/1.7778*.5,.5-p.y*.5);}
vec2 deep(vec2 uv,float id,vec2 m){vec2 q=uv;for(int i=0;i<4;i++)q=uv+m*(dz(q,id)-.32);return clamp(q,.002,.998);}
`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sleep = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
  const CH = [[4], [0, 1], [2, 3, 4, 5], [5], [2], [3]].map((s, i) => ({ n: T.ch[i], s }));  $('#scr').innerHTML = `<canvas id="pic" aria-hidden="true"></canvas><div class="fx"></div>
<div class="hd"><b class="logo">${use('mark')}Vitro</b><span class="hq" id="hq"></span></div>
<main class="ov" id="ov" aria-live="polite"></main>
<div class="ld" id="ld" role="status"><div class="sp"><div class="bars"><s></s><s></s><s></s><s></s><s></s><s></s><s></s></div></div><p id="lt"></p><div class="lp"><u></u></div></div>
<div class="osd" id="osd"><b></b><span></span></div>
<div class="vol" id="vol"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 9.500h3.500L12 6v12l-4.500-3.500H4z"/><path class="w" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M15 9.500a4 4 0 0 1 0 5M17.500 7a8 8 0 0 1 0 10"/><path class="x" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" d="m15.500 9.500 5 5m0-5-5 5"/></svg><div><u></u></div><b></b></div>
<div class="off" id="off">${T.off}</div>`;
  const st = { ch: 0, sub: 0, on: false, busy: 0, vol: 40, mute: false, play: true, pos: .78, foc: 0, scene: 4 };
  const U = { X: 1, PX: 0, LD: 1, PW: 0 }, anim = {};
  const to = (k, v, ms, ease = t => t * t * (3 - 2 * t)) => new Promise(r => { const a = U[k], t0 = performance.now(), id = anim[k] = {}; if (calm || !ms) { U[k] = v; return r(); } const f = n => { if (anim[k] !== id) return r(); const t = clamp((n - t0) / ms, 0, 1); U[k] = a + (v - a) * ease(t); t < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });

  // small key click, silent when the set is muted
  let ac; const tick = (f = 900) => { if (st.mute || !st.vol) return; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, ac.currentTime); o.frequency.exponentialRampToValueAtTime(f * .55, ac.currentTime + .05); g.gain.setValueAtTime(st.vol / 100 * .12, ac.currentTime); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + .07); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .08); } catch {} };

  const btn = (k, i, t, c = '') => `<button class="f ${c}" data-do="${k}">${i ? use(i) : ''}<span>${t}</span></button>`;
  const page = {
    0: () => `<p class="h1">${T.home[0]}</p><p>${T.home[1]}</p><div class="row">${btn('go4', 'i-down', T.get, 'w')}${btn('go1', 'i-play', T.watch)}</div>`,
    1: () => { const m = T.live[st.sub]; return `<div class="score"><span class="live">${T.onair}</span><b>${m[1]}</b><em>${m[2]}</em><b>${m[3]}</b><time id="ck"></time></div><h2>${m[0]}</h2><p id="nt">${T.weak[0]}</p><div class="row">${btn('weak', 'i-wave', T.weaken, 'w')}${btn('next', 'i-next', m[4])}</div>`; },
    2: () => { const s = S[st.scene]; return `<div class="nx" id="nx"><span class="ring"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="a" cx="20" cy="20" r="17" pathLength="100"/></svg><b id="nc"></b></span><div><small>${T.upnext}</small><strong>${S[CH[2].s[(st.sub + 1) % 4]].t}</strong></div>${btn('next', 'i-play', T.play, 'w')}</div><small class="k">${s.k}</small><h2>${s.t}</h2><div class="tl"><u id="tf"></u></div><div class="tt"><span id="ta"></span><span>${fa('52:00')}</span></div><div class="row c" dir="ltr">${btn('b10', '', '−10', 'o')}${btn('pp', st.play ? 'i-pause' : 'i-play', '', 'o big')}${btn('f10', '', '+10', 'o')}${btn('next', 'i-next', '', 'o')}</div>`; },
    3: () => `<h2>${T.feath}</h2><div class="six">${T.feats.map((f, i) => btn('ft' + i, f[0], f[1])).join('')}</div>`,
    4: () => `<h2>${T.geth}</h2><div class="two">${T.dl.map(d => `<a class="f" data-do="dl" href="${d[2]}">${use('i-down')}<span><b>${d[0]}</b><i>${d[1]}</i></span></a>`).join('')}</div><p class="s">${T.only}</p>`,
    5: () => `<h2>${T.faqh}</h2><div class="qs">${T.faq.map((q, i) => btn('q' + i, '', q[0])).join('')}</div>`,
  };
  const items = () => [...document.querySelectorAll('#ov .f')].filter(e => e.offsetParent && !(e.closest('.nx') && !e.closest('.nx').classList.contains('on')));
  const focus = i => { const l = items(); if (!l.length) return; st.foc = clamp(i, 0, l.length - 1); l.forEach((e, k) => e.classList.toggle('on', k === st.foc)); const o = $('#ov'), a = l[st.foc].getBoundingClientRect(), b = o.getBoundingClientRect(); if (a.top < b.top) o.scrollTop -= b.top - a.top + 6; else if (a.bottom > b.bottom) o.scrollTop += a.bottom - b.bottom + 6; };
  const draw = (f = 0) => { $('#ov').innerHTML = page[st.ch](); $('#ov').dataset.c = st.ch; $('#ov').scrollTop = 0; focus(f); clock(); };
  const move = d => {
    const l = items(), c = l[st.foc]; if (!c) return; const r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let best = -1, bv = 1e9;
    l.forEach((e, i) => { if (e === c) return; const q = e.getBoundingClientRect(), dx = q.left + q.width / 2 - x, dy = q.top + q.height / 2 - y, m = { up: -dy, down: dy, left: -dx, right: dx }[d], o = d === 'up' || d === 'down' ? Math.abs(dx) : Math.abs(dy); if (m > 8 && m + o * 2 < bv) { bv = m + o * 2; best = i; } });
    if (best >= 0) focus(best); else if (d === 'up' || d === 'down') { $('#scr').classList.remove('nudge'); void $('#scr').offsetWidth; $('#scr').classList.add('nudge'); }
  };

  // ---- loading, the way a player does it: connect, buffer, then sharpen step by step
  const steps = [[14, '144'], [34, '360'], [80, '720'], [0, 'Full HD']], hq = t => { $('#hq').textContent = fa(t); };
  const load = async (id, msgs) => {
    const L = $('#ld'), u = L.querySelector('.lp u'), a = L.querySelector('.a'); L.classList.add('on'); const go = p => { L.style.setProperty('--p', p); u.style.width = p + '%'; if (a) a.style.strokeDashoffset = 100 - p; document.documentElement.style.setProperty('--load', p / 100); };
    for (let i = 0, p = 0; i < msgs.length; i++) { $('#lt').textContent = msgs[i]; const end = (i + 1) / msgs.length * 100; while (p < end) { p = calm ? end : Math.min(end, p + 5 + Math.random() * 13); go(p); await sleep(38); if (st.busy !== id) return false; } }
    if (gl) await got[st.scene](); await sleep(60); L.classList.remove('on'); return st.busy === id;
  };
  const sharpen = async id => { for (const [p, t] of steps) { if (st.busy !== id) return; U.PX = p; hq(t); await sleep(170); } U.PX = 0; };
  const osd = () => { const o = $('#osd'); o.firstChild.textContent = fa(st.ch + 1); o.lastChild.textContent = CH[st.ch].n; o.classList.add('on'); clearTimeout(osd.t); osd.t = setTimeout(() => o.classList.remove('on'), 1900); };
  const tune = async (ch, sub = 0, why = 'ch') => {
    if (!st.on) return; const id = st.busy = Math.random(); st.ch = ch; st.sub = sub; st.scene = CH[ch].s[sub]; st.play = true; st.pos = why === 'next' ? .0 : .78; st.ready = false; weak.id = 0;
    $('#ov').classList.add('hide'); hq(''); osd(); sync(); U.X = 0; U.PX = 0; to('LD', 1, 200); await to('X', 1, 260);
    if (st.busy !== id) return; if (gl) got[st.scene](); if (!await load(id, T.load[why === 'next' ? 2 : ch === 1 ? 1 : 0])) return;
    draw(ch === 2 ? items().length : 0); if (ch === 2) focus(items().findIndex(e => e.dataset.do === 'pp')); $('#ov').classList.remove('hide'); st.ready = true; to('LD', 0, 420); sharpen(id);
  };
  const weak = async () => { const id = weak.id = Math.random(), n = $('#nt'), say = t => { if (n.isConnected) n.textContent = t; }; for (const [i, [p, t]] of [[80, '720'], [34, '360'], [22, '240'], [80, '720'], [0, 'Full HD']].entries()) { U.PX = p; hq(t); say(T.weak[i + 1]); await sleep(1150); if (weak.id !== id) return; } };
  const power = async () => {
    if (st.on) { st.on = false; st.busy = 0; st.ready = false; $('#ov').classList.add('hide'); $('#ld').classList.remove('on'); hq(''); await to('PW', 0, 480); if (!st.on) $('#tv').classList.add('dark'); sync(); return; }
    st.on = true; $('#tv').classList.remove('dark'); sync(); const id = st.busy = Math.random(); U.LD = 1; await to('PW', 1, 620); if (st.busy !== id) return; $('#ld').classList.add('boot');
    if (await load(id, T.load[3])) { $('#ld').classList.remove('boot'); draw(); osd(); $('#ov').classList.remove('hide'); st.ready = true; to('LD', 0, 500); sharpen(id); } $('#ld').classList.remove('boot');
  };
  const volume = d => { if (d === 0) st.mute = !st.mute; else { st.mute = false; st.vol = clamp(st.vol + d, 0, 100); } const v = $('#vol'), n = st.mute ? 0 : st.vol; v.classList.add('on'); v.classList.toggle('m', !n); v.querySelector('u').style.width = n + '%'; v.querySelector('b').textContent = fa(n); clearTimeout(volume.t); volume.t = setTimeout(() => v.classList.remove('on'), 1500); sync(); };
  const next = () => { const c = CH[st.ch]; c.s.length > 1 ? tune(st.ch, (st.sub + 1) % c.s.length, 'next') : tune((st.ch + 1) % 6); };
  const back = () => { const d = $('#ov .det'); if (d) { const f = +d.dataset.f; draw(f); } else if (st.ch) tune(0); };
  const act = k => {
    const m = k.match(/^([a-z]+)(\d+)?$/), i = +m[2];
    if (m[1] === 'go') return tune(i); if (k === 'weak') return weak(); if (k === 'next') return next(); if (k === 'pp') { st.play = !st.play; const b = $('#ov [data-do=pp]'); if (b) b.innerHTML = use(st.play ? 'i-pause' : 'i-play'); return; }
    if (k === 'b10' || k === 'f10') { if (st.ch === 2) { st.pos = clamp(st.pos + (k === 'f10' ? .06 : -.06), 0, .99); clock(); } return; }
    if (m[1] === 'ft' || m[1] === 'q') { const f = m[1] === 'ft' ? T.feats[i] : ['i-q', '', ...T.faq[i]]; $('#ov').innerHTML = `<div class="det" data-f="${i}">${use(f[0], 'ic')}<h2>${f[2]}</h2><p>${f[3]}</p><div class="row">${btn('back', '', T.back, 'w')}${m[1] === 'ft' ? btn('ft' + (i + 1) % 6, 'i-next', T.next) : ''}</div></div>`; focus(0); return; }
    if (k === 'back') back();
  };
  const press = k => {
    tick(k === 'ok' ? 1250 : k[0] === 'n' ? 1050 : 850); if (navigator.vibrate) navigator.vibrate(8);
    if (k === 'power') return power(); if (!st.on) return power();
    if (/^n[1-6]$/.test(k)) return tune(k[1] - 1); if (k === 'ch+') return tune((st.ch + 1) % 6); if (k === 'ch-') return tune((st.ch + 5) % 6); if (k === 'vol+') return volume(5); if (k === 'vol-') return volume(-5); if (k === 'mute') return volume(0); if (k === 'home') return tune(0); if (k === 'next') return next(); if (k === 'back') return back();
    if (!st.ready) return; if (k === 'play') return st.ch === 2 ? act('pp') : tune(2); if (k === 'ok') { const e = items()[st.foc]; if (e?.href) return e.click(); if (e) { e.classList.add('hit'); setTimeout(() => e.classList.remove('hit'), 160); act(e.dataset.do); } return; } move(k);
  };
  document.addEventListener('click', e => { const k = e.target.closest('[data-k]'), d = e.target.closest('#ov [data-do]'); if (k) press(k.dataset.k); else if (d) { tick(1250); focus(items().indexOf(d)); if (!d.href) act(d.dataset.do); } else if (!st.on && e.target.closest('#scr')) press('power'); });
  addEventListener('keydown', e => { const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', Escape: 'back', Backspace: 'back', '+': 'vol+', '=': 'vol+', '-': 'vol-', m: 'mute', n: 'next', ' ': 'play' }[e.key] || (/^[1-6]$/.test(e.key) ? 'n' + e.key : ''); if (!m || !near() || e.ctrlKey || e.metaKey || e.altKey || (e.key === 'Enter' || e.key === ' ') && e.target.closest('button:focus-visible')) return; e.preventDefault(); const b = document.querySelector(`[data-k="${m}"]`); if (b) { b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 130); } press(m); });
  // a swipe on the picture changes channel
  let sw = null; $('#scr').addEventListener('pointerdown', e => { sw = [e.clientX, e.clientY]; }); $('#scr').addEventListener('pointerup', e => { if (sw) { const dx = e.clientX - sw[0]; if (Math.abs(dx) > 60 && Math.abs(e.clientY - sw[1]) < 50) press(dx > 0 ? 'ch+' : 'ch-'); } sw = null; });
  const hooks = []; const sync = () => { document.querySelectorAll('[data-k^=n][data-k]').forEach(b => { if (/^n\d$/.test(b.dataset.k)) b.setAttribute('aria-pressed', st.on && +b.dataset.k[1] === st.ch + 1); }); document.body.classList.toggle('on', st.on); hooks.forEach(f => f(st)); };
  const mm = s => fa(`${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`); let gt = 88 * 60 + 12;
  const clock = () => { const c = $('#ck'); if (c) c.textContent = st.sub === 1 ? '' : mm(gt); const f = $('#tf'); if (f) { f.style.width = st.pos * 100 + '%'; $('#ta').textContent = mm(st.pos * 3120); const n = $('#nx'), left = Math.ceil((1 - st.pos) / .02), on = st.pos > .88; if (on !== n.classList.contains('on')) { n.classList.toggle('on', on); focus(items().findIndex(e => on ? e.closest('.nx') : e.dataset.do === 'pp')); } $('#nc').textContent = fa(Math.min(6, left)); n.style.setProperty('--r', (1 - (1 - st.pos) / .12) * 100); } };
  setInterval(() => { if (!st.ready || !near()) return; gt += .25; if (st.ch === 2 && st.play) { st.pos += .005; if (st.pos >= 1) { st.pos = .999; return next(); } } clock(); }, 250);

  // ---- the picture
  const FR = CAMERA + `uniform sampler2D B;uniform float ib,fb,X,PX,LD,PW;uniform vec2 mv;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 one(sampler2D s,float id,float fx,vec2 p,float as){vec2 u=deep(cov(p,as,fx,1.10),id,mv);return texture2D(s,u).rgb;}
vec3 pic(vec2 p,float as){return one(B,ib,fb,p,as);}
void main(){vec2 st=gl_FragCoord.xy/R;float as=R.x/R.y;vec3 c;
 vec2 k=st*2.-1.;k*=1.+dot(k.yx*k.yx,vec2(.035));if(max(abs(k.x),abs(k.y))>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}st=k*.5+.5;float py=smoothstep(0.,.7,PW),qx=smoothstep(.45,1.,PW);vec2 o=st-.5;o.y/=max(py*py,.004);o.x/=max(.02+qx,.02);if(max(abs(o.x),abs(o.y))>.5){gl_FragColor=vec4(0.,0.,0.,1.);return;}st=o+.5;float roll=(1.-X)*1.2;st.y=fract(st.y+roll*step(X,.999));st.x+=(h(vec2(floor(st.y*70.),floor(T*24.)))-.5)*.10*LD*LD;
 vec2 s=st;if(PX>1.)s=(floor(st*vec2(PX*as,PX))+.5)/vec2(PX*as,PX);vec2 p=(s*2.-1.)*vec2(as,1.);
 c=pic(p,as);float n=h(floor(gl_FragCoord.xy/2.)+fract(T*7.)*vec2(91.,57.)),sl=smoothstep(.12,.55,LD);c=mix(c,vec3(n*n*.9),sl*.86);c+=smoothstep(.10,0.,abs(fract(st.y+T*.31)-.5))*.10*(LD+.12);c.r=mix(c.r,pic(p+vec2(.012,0.),as).r,(1.-sl)*.6);c*=.90+.10*sin(gl_FragCoord.y*2.1);c*=1.12;float fl=smoothstep(.25,.0,PW)*step(.001,PW);c=mix(c,vec3(.9,1.,1.),max(fl,(1.-smoothstep(.6,1.,PW))*.7));vec2 v=st-.5;c*=1.-dot(v,v)*.75;
 gl_FragColor=vec4(c,1.);}`;
  const cv = $('#pic'), amb = document.querySelectorAll('[data-amb]');
  const tx = [], got = S.map((s, i) => () => got[i].p ??= image(PIC + s.id + '.jpg').then(im => { tx[i] = texture(gl, 0, im); }).catch(() => {}));
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { cv.style.background = `url(${PIC}dragon.jpg) center/cover`; power(); } else Promise.all([image(PIC + 'depth.jpg'), got[4]()]).then(([d]) => {
    const u = program(gl, `precision highp float;uniform vec2 R;uniform float T;\n` + FR); texture(gl, 2, d); let last = 0, m = [0, 0], g = [0, 0], fr = 0;
    addEventListener('pointermove', e => { g = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; });
    const fit = () => { const q = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.25); cv.width = Math.max(2, cv.clientWidth * q); cv.height = Math.max(2, cv.clientHeight * q); gl.viewport(0, 0, cv.width, cv.height); }; fit(); new ResizeObserver(fit).observe(cv);
    const cx = [...amb].map(a => a.getContext('2d'));
    const loop = now => { requestAnimationFrame(loop); if (!near()) return; const dt = Math.min(.05, (now - last) / 1000); last = now; m = m.map((v, i) => v + (g[i] - v) * Math.min(1, dt * 4)); const as = cv.width / cv.height, pan = i => as > 1.45 ? .5 : S[i].pan[0] + (S[i].pan[1] - S[i].pan[0]) * (calm ? .5 : .5 - .5 * Math.cos(now / 5200));
      const sc = tx[st.scene] ? st.scene : 4; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tx[sc]); gl.uniform1i(u.B, 1); gl.uniform1i(u.dep, 2); gl.uniform1f(u.ib, sc); gl.uniform1f(u.fb, pan(sc)); gl.uniform2f(u.R, cv.width, cv.height); gl.uniform1f(u.T, calm ? 3 : now / 1000 % 600); gl.uniform2f(u.mv, -m[0] * .026 + Math.sin(now / 2300) * .010 * !calm, m[1] * .016); for (const k in U) gl.uniform1f(u[k], U[k]);
      gl.drawArrays(gl.TRIANGLES, 0, 3); if (fr++ % 3 === 0) cx.forEach(c => c.drawImage(cv, 0, 0, c.canvas.width, c.canvas.height)); };
    requestAnimationFrame(loop); setTimeout(power, 350); setTimeout(() => got.forEach(g => g()), 2500);
  });
  sync();
// two real knobs: channel clicks into six places, volume turns freely
const knob = (el, get, set, step) => { let a0 = null, acc = 0, shown = get(); const show = () => { shown += (get() - shown) * .25; el.style.transform = `rotate(${shown}deg)`; requestAnimationFrame(show); }; show(); const ang = e => { const r = el.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; }; let tap = 0;
  el.onpointerdown = e => { a0 = ang(e); acc = 0; tap = 0; el.setPointerCapture(e.pointerId); }; el.onpointermove = e => { if (a0 == null) return; const a = ang(e), d = (a - a0 + 540) % 360 - 180; a0 = a; acc += d; tap += Math.abs(d); while (Math.abs(acc) >= step) { set(Math.sign(acc)); acc -= Math.sign(acc) * step; } }; el.onpointerup = el.onpointercancel = e => { if (a0 != null && tap < 5 && e.type === 'pointerup') set(1); a0 = null; };
  el.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); set(d); } }; };
knob($('#kc'), () => -125 + st.ch * 50, d => press(d > 0 ? 'ch+' : 'ch-'), 42); knob($('#kv'), () => -140 + (st.mute ? 0 : st.vol) * 2.8, d => press(d > 0 ? 'vol+' : 'vol-'), 14);
hooks.push(s => { $('#now').textContent = s.on ? CH[s.ch].n : T.offs; $('#kc').setAttribute('aria-valuenow', s.ch + 1); $('#kv').setAttribute('aria-valuenow', s.vol); });
  // Newest version number, from the same file the app reads. The download links never change.
  fetch('https://raw.githubusercontent.com/mrcaeed/vitro-updates/main/update.json').then(r => r.json()).then(u => { if (/^[\d.]+$/.test(u.versionName)) document.querySelectorAll('[data-version]').forEach(e => { e.textContent = fa(u.versionName); }); }).catch(() => {});
}
