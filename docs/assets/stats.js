// Counts page views and presses on the download buttons for the private statistics page. No cookies, no identity.
(() => {
if (location.hostname !== 'vitroplayer.com' || /(^|; )vitro_me=1/.test(document.cookie) || navigator.webdriver) return; // not previews, not the owner, not robots
const send = b => { try { const t = JSON.stringify(b), u = 'https://stats.vitroplayer.com/v'; navigator.sendBeacon && navigator.sendBeacon(u, t) || fetch(u, { method: 'POST', body: t, keepalive: true, mode: 'no-cors' }).catch(() => {}); } catch (e) {} };
const q = new URLSearchParams(location.search), seen = () => send({ p: location.pathname, r: document.referrer, f: q.get('from') || q.get('utm_source') || '', l: document.documentElement.lang });
document.prerendering ? document.addEventListener('prerenderingchange', seen, { once: true }) : seen();
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href*="/releases/latest/download/"]'); if (a) send({ d: a.dataset.dev || a.dataset.get || (/\.exe$/.test(a.pathname) ? 'win' : 'apk') }); }, true);
})();
