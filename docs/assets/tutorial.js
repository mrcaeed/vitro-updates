// Tutorial videos: a small player with one mark per step and the captions of the page's own language.
(() => {
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
$$('.vtu').forEach(f => {
  const v = $('video', f), S = f.dataset.s.split(' ').map(Number), end = S.at(-1), bar = $('.tts', f), U = $$('.tts u', f), P = $$('.ttc p', f), tm = $('time', f), T = v.textTracks[0]; let raf = 0, step = 0;
  if (T) T.mode = 'disabled';
  const draw = () => { const t = Math.min(v.currentTime, end - .01), k = S.findIndex((a, i) => t >= a && t < S[i + 1]); U.forEach((u, i) => { u.style.transform = `scaleX(${Math.max(0, Math.min(1, (t - S[i]) / (S[i + 1] - S[i]))).toFixed(4)})`; }); if (k !== step) { step = k; P.forEach((p, i) => p.classList.toggle('on', i === k)); } tm.textContent = clock(t) + ' / ' + clock(end); bar.setAttribute('aria-valuenow', Math.round(t)); };
  const loop = () => { draw(); raf = v.paused ? 0 : requestAnimationFrame(loop); };
  const toggle = () => { if (v.paused) { if (v.ended) v.currentTime = 0; v.play().catch(() => {}); } else v.pause(); };
  v.addEventListener('play', () => { f.classList.add('play'); $$('.vtu video').forEach(o => o !== v && o.pause()); raf = raf || requestAnimationFrame(loop); }); v.addEventListener('pause', () => f.classList.remove('play')); v.addEventListener('seeked', draw);
  $('.ttv', f).addEventListener('click', toggle); $('.ttk', f).addEventListener('click', toggle);
  const go = t => { v.currentTime = Math.max(0, Math.min(end - .05, t)); if (v.readyState < 1) { v.preload = 'auto'; v.addEventListener('loadedmetadata', () => { v.currentTime = t; }, { once: true }); v.load(); } draw(); };
  const at = e => { const r = bar.getBoundingClientRect(); go((e.clientX - r.left) / r.width * end); };
  bar.addEventListener('pointerdown', e => { bar.setPointerCapture(e.pointerId); at(e); }); bar.addEventListener('pointermove', e => { if (bar.hasPointerCapture(e.pointerId)) at(e); });
  bar.addEventListener('keydown', e => { const d = { ArrowRight: 5, ArrowLeft: -5 }[e.key]; if (d) { e.preventDefault(); go(v.currentTime + d); } });
  $('.ttf', f).addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else if (f.requestFullscreen) f.requestFullscreen(); else if (v.webkitEnterFullscreen) { v.play().catch(() => {}); v.webkitEnterFullscreen(); } });
  // the phone's own full-screen player shows the captions as subtitles
  v.addEventListener('webkitbeginfullscreen', () => { if (T) T.mode = 'showing'; }); v.addEventListener('webkitendfullscreen', () => { if (T) T.mode = 'disabled'; });
});
$$('[data-tut]').forEach(b => b.addEventListener('click', e => { const d = document.getElementById('tut-' + b.dataset.tut); if (!d || !d.showModal) return; e.preventDefault(); const v = $('video', d); if (v.dataset.poster) v.poster = v.dataset.poster; d.showModal(); v.play().catch(() => {}); }));
$$('.ttd').forEach(d => { d.addEventListener('close', () => $('video', d).pause()); d.addEventListener('click', e => { if (e.target === d || e.target.closest('.ttx')) d.close(); }); });
})();
