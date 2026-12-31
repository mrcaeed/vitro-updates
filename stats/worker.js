// Cloudflare Worker "vitro-stats" (stats.vitroplayer.com): counts site visits, download clicks and app use.
// Bindings: DB = D1 vitro-stats (see schema.sql); SYNC = D1 vitro-sync (optional, only counted). Cron: every 10 minutes.
// No cookies for visitors and no IP is stored: a visitor is a hash that uses a random key thrown away after two days.
const SITE = 'https://vitroplayer.com';
const PAGE = 'https://raw.githubusercontent.com/mrcaeed/vitro-updates/main/stats/page.html';
const RELEASES = 'https://api.github.com/repos/mrcaeed/vitro-updates/releases?per_page=100';
const HOUR = 3600e3, DAY = 24 * HOUR;

const dayOf = t => new Date(t + 3.5 * HOUR).toISOString().slice(0, 10); // days change at midnight in Tehran
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const rnd = () => hex(crypto.getRandomValues(new Uint8Array(24)));
const cut = (s, n) => (typeof s === 'string' ? s : '').slice(0, n);

const SOURCES = [
  ['chatgpt', /(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com)$/], ['gemini', /^(gemini|bard)\.google\.com$/], ['claude', /(^|\.)claude\.ai$/],
  ['perplexity', /(^|\.)perplexity\.ai$/], ['copilot', /^copilot\.(microsoft|cloud\.microsoft)/], ['deepseek', /(^|\.)deepseek\.com$/], ['grok', /(^|\.)(grok\.com|x\.ai)$/],
  ['google', /(^|\.)google\.[a-z.]+$|googlequicksearchbox/], ['bing', /(^|\.)bing\.com$/], ['duckduckgo', /(^|\.)duckduckgo\.com$/], ['yandex', /(^|\.)(yandex|ya)\.[a-z.]+$/], ['yahoo', /(^|\.)yahoo\.com$/],
  ['telegram', /(^|\.)(t\.me|telegram\.(org|me))$|org\.telegram/], ['instagram', /(^|\.)instagram\.com$|com\.instagram/], ['whatsapp', /(^|\.)(whatsapp\.com|wa\.me)$|com\.whatsapp/],
  ['youtube', /(^|\.)(youtube\.com|youtu\.be)$/], ['x', /(^|\.)(twitter\.com|x\.com|t\.co)$/], ['facebook', /(^|\.)(facebook\.com|fb\.com|fb\.me)$/], ['reddit', /(^|\.)reddit\.com$|com\.reddit/],
  ['github', /(^|\.)github\.com$/], ['naviru', /(^|\.)(naviruvpn\.com|godl\.asia)$/],
];
/** Where a visitor came from: a tag in the link (?from= or ?utm_source=) wins over the page they came from. */
function source(ref, tag) {
  let host = '', full = '';
  try { const u = new URL(ref); host = u.hostname.toLowerCase().replace(/^www\./, ''); if (/^(https?|android-app):$/.test(u.protocol)) full = (u.protocol === 'android-app:' ? 'android-app://' : '') + host + (u.pathname === '/' ? '' : u.pathname); else host = ''; } catch {}
  if (host === 'vitroplayer.com' || host.endsWith('.vitroplayer.com')) host = full = '';
  tag = cut(tag, 40).toLowerCase().replace(/[^\p{L}\p{N}._-]/gu, '');
  const named = h => SOURCES.find(s => s[1].test(h) || s[0] === h)?.[0];
  return { src: tag ? named(tag) || tag : host ? named(host) || cut(host, 80) : 'direct', ref: cut(full, 160) };
}
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|whatsapp\/|curl|wget|python|axios|node-fetch|okhttp|ktor|GPTBot|ChatGPT-User|ClaudeBot|Perplexity-User|uptime|monitor/i;
function agent(ua) {
  const tv = /\bTV\b|SmartTV|SMART-TV|BRAVIA|AFT[A-Z]|MiBOX|Mi ?Box|Shield|Tizen|Web0S|GoogleTV|CrKey/i.test(ua), tab = /iPad|Tablet/i.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua));
  const os = /Web0S/i.test(ua) ? 'LG webOS' : /Tizen/i.test(ua) ? 'Samsung Tizen' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'other';
  const br = /Edg(A|iOS)?\//.test(ua) ? 'Edge' : /OPR\/|OPT\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /YaBrowser/.test(ua) ? 'Yandex' : /Instagram/.test(ua) ? 'Instagram' : /Telegram/.test(ua) ? 'Telegram' : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'other';
  return { dev: tv ? 'tv' : tab ? 'tablet' : /Mobile|iPhone|iPod/.test(ua) ? 'phone' : 'desktop', os, br };
}

let salt = { day: '', v: '' };
async function visitor(env, req, day, ua) {
  if (salt.day !== day) {
    await env.DB.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind('salt:' + day, rnd()).run();
    salt = { day, v: (await env.DB.prepare('SELECT v FROM kv WHERE k = ?').bind('salt:' + day).first()).v };
  }
  return (await sha(salt.v + '|' + (req.headers.get('cf-connecting-ip') || '') + '|' + ua)).slice(0, 20);
}

const open = () => ({ 'access-control-allow-origin': SITE, 'cache-control': 'no-store' });
const done = (status = 204) => new Response(null, { status, headers: open() });
async function body(req) { if (Number(req.headers.get('content-length')) > 4000) return null; const t = await req.text(); if (t.length > 2000) return null; try { const j = JSON.parse(t); return j && typeof j === 'object' ? j : null; } catch { return null; } }

/** A flood from one address is dropped before it costs a database write (the free plan has a daily limit). Counted per running copy of the Worker,
 *  so it is a brake, not a wall. Generous, because whole mobile networks can share one address. */
const ipOf = req => { const ip = req.headers.get('cf-connecting-ip') || ''; return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip; };
let seen = new Map(), seenAt = 0;
function flood(req, max = 300) {
  const t = Date.now(); if (t - seenAt > 10 * 6e4 || seen.size > 20000) { seen = new Map(); seenAt = t; }
  const ip = ipOf(req), n = (seen.get(ip) || 0) + 1; seen.set(ip, n); return n > max;
}

/** A page view ({p, r, f, l}) or a press on a download button ({d}) on the site. */
async function web(req, env) {
  if (req.headers.get('origin') !== SITE) return done(403);
  if (flood(req)) return done(429);
  const j = await body(req), ua = cut(req.headers.get('user-agent'), 400);
  if (!j) return done(400);
  if (!ua || BOT.test(ua)) return done();
  const t = Date.now(), day = dayOf(t), vid = await visitor(env, req, day, ua);
  if (j.d) {
    if (!['tv', 'phone', 'win', 'apk'].includes(j.d)) return done(400);
    await env.DB.prepare('INSERT INTO clicks (day, vid, what, ts, n) VALUES (?, ?, ?, ?, 1) ON CONFLICT (day, vid, what) DO UPDATE SET n = n + 1 WHERE n < 50').bind(day, vid, j.d, t).run();
    return done();
  }
  const path = cut(j.p, 80); if (!/^\/[\w./-]*$/.test(path)) return done(400);
  const s = source(cut(j.r, 500), j.f), a = agent(ua), cf = req.cf || {};
  const r = await env.DB.prepare('INSERT INTO visits (day, vid, first, last, views, src, ref, page, dev, os, br, country, city, lang) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (day, vid) DO UPDATE SET views = views + 1, last = excluded.last WHERE views < 300')
    .bind(day, vid, t, t, s.src, s.ref, path, a.dev, a.os, a.br, cut(cf.country, 2), cut(cf.city, 60), /^[a-z]{2,3}(-[A-Za-z]{2})?$/.test(j.l) ? cut(j.l, 5) : '').run();
  if (r.meta.changes) await env.DB.prepare('INSERT INTO pages (day, path, n) VALUES (?, ?, 1) ON CONFLICT (day, path) DO UPDATE SET n = n + 1').bind(day, path).run();
  return done();
}

/** The app says "I'm open" every ten minutes: {id, p, v, on, m, fresh}. Nothing about the account or what is watched. */
async function app(req, env) {
  if (flood(req)) return done(429);
  const j = await body(req);
  if (!j || typeof j.id !== 'string' || typeof j.v !== 'string' || !/^[a-f0-9]{32}$/.test(j.id) || !['tv', 'phone', 'desktop'].includes(j.p) || !/^\d{1,3}(\.\d{1,5}){1,2}$/.test(j.v)) return done(400);
  const t = Date.now(), day = dayOf(t), m = Math.min(15, Math.max(0, Math.round(Number(j.m) || 0))), on = j.on === true ? 1 : 0;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO app (day, id, plat, ver, country, first, last, mins, playing) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (day, id) DO UPDATE SET ver = excluded.ver, country = excluded.country, last = excluded.last, mins = min(1440, mins + excluded.mins), playing = excluded.playing')
      .bind(day, j.id, j.p, j.v, cut(req.cf?.country, 2), t, t, m, on),
    env.DB.prepare('INSERT OR IGNORE INTO devices (id, day, fresh, plat) VALUES (?, ?, ?, ?)').bind(j.id, day, j.fresh === true ? 1 : 0, j.p),
  ]);
  return done();
}

/** Real download numbers from GitHub: every ten minutes the growth since the last look goes to today. */
async function downloads(env, get = fetch) {
  const r = await get(RELEASES, { headers: { 'user-agent': 'vitro-stats', accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error('GitHub ' + r.status);
  const now = {}; for (const x of await r.json()) for (const a of x.assets) if (/^Vitro(-Setup)?\.(apk|exe)$/.test(a.name)) now[x.tag_name + '/' + a.name] = a.download_count;
  const old = Object.fromEntries((await env.DB.prepare('SELECT k, n FROM gh_last').all()).results.map(x => [x.k, x.n])), first = !Object.keys(old).length;
  const day = first ? 'before' : dayOf(Date.now()), grow = {}, q = [];
  for (const [k, n] of Object.entries(now)) {
    if (n === old[k]) continue;
    const name = k.split('/')[1]; grow[name] = (grow[name] || 0) + (n > (old[k] || 0) ? n - (old[k] || 0) : n); // a replaced file starts again from zero
    q.push(env.DB.prepare('INSERT INTO gh_last (k, n) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET n = excluded.n').bind(k, n));
  }
  for (const [a, n] of Object.entries(grow)) if (n) q.push(env.DB.prepare('INSERT INTO gh (day, asset, n) VALUES (?, ?, ?) ON CONFLICT (day, asset) DO UPDATE SET n = n + excluded.n').bind(day, a, n));
  q.push(env.DB.prepare("INSERT INTO kv (k, v) VALUES ('gh_at', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v").bind(String(Date.now())));
  await env.DB.batch(q);
}

/** range: "today", "yesterday" or a number of days. The daily series always reach back 30 days or more, for the chart and the day cards. */
async function numbers(env, range) {
  const t = Date.now(), y = dayOf(t - DAY), days = Math.min(365, Math.max(1, parseInt(range) || 30));
  const to = range === 'yesterday' ? y : dayOf(t), from = range === 'yesterday' ? y : range === 'today' ? to : dayOf(t - (days - 1) * DAY), since = dayOf(t - (Math.max(days, 30) - 1) * DAY), D = env.DB, p = (s, ...a) => D.prepare(s).bind(...a);
  const V = 'FROM visits WHERE day BETWEEN ? AND ?', by = c => p(`SELECT ${c} AS k, count(*) AS n ${V} GROUP BY 1 ORDER BY 2 DESC LIMIT 40`, from, to);
  const names = ['daily', 'hours', 'src', 'ref', 'country', 'city', 'dev', 'os', 'br', 'lang', 'pages', 'clicks', 'clickSrc', 'last', 'appDaily', 'appUsers', 'appVer', 'appCountry', 'installs', 'devices', 'gh', 'kv'];
  const r = await D.batch([
    p(`SELECT day, count(*) AS n, sum(views) AS v ${V} GROUP BY day`, since, dayOf(t)),
    p(`SELECT day, CAST((first + 12600000) / 3600000 % 24 AS INTEGER) AS h, count(*) AS n FROM visits WHERE day >= ? GROUP BY 1, 2`, y),
    p(`SELECT src AS k, count(*) AS n ${V} GROUP BY 1 ORDER BY 2 DESC LIMIT 60`, from, to),
    p(`SELECT ref AS k, count(*) AS n ${V} AND ref <> '' GROUP BY 1 ORDER BY 2 DESC LIMIT 40`, from, to),
    by('country'), p(`SELECT city || '|' || country AS k, count(*) AS n ${V} AND city <> '' GROUP BY 1 ORDER BY 2 DESC LIMIT 40`, from, to), by('dev'), by('os'), by('br'), by('lang'),
    p('SELECT path AS k, sum(n) AS n FROM pages WHERE day BETWEEN ? AND ? GROUP BY 1 ORDER BY 2 DESC LIMIT 40', from, to),
    p('SELECT day, what AS k, count(*) AS n FROM clicks WHERE day >= ? GROUP BY 1, 2', since),
    p('SELECT v.src AS k, count(DISTINCT c.day || c.vid) AS n FROM clicks c JOIN visits v ON v.day = c.day AND v.vid = c.vid WHERE c.day BETWEEN ? AND ? GROUP BY 1 ORDER BY 2 DESC LIMIT 40', from, to),
    p('SELECT last AS t, src, ref, page, dev, os, br, country, city, views, (SELECT group_concat(what) FROM clicks c WHERE c.day = v.day AND c.vid = v.vid) AS got FROM visits v WHERE day >= ? ORDER BY last DESC LIMIT 40', y),
    p('SELECT day, plat AS k, count(*) AS n, sum(mins) AS m, sum(mins > 0) AS w FROM app WHERE day >= ? GROUP BY 1, 2', since),
    p('SELECT plat AS k, count(DISTINCT id) AS n, sum(mins) AS m FROM app WHERE day BETWEEN ? AND ? GROUP BY 1', from, to),
    p('SELECT ver AS k, count(DISTINCT id) AS n FROM app WHERE day >= ? GROUP BY 1 ORDER BY 2 DESC LIMIT 20', dayOf(t - 6 * DAY)),
    p('SELECT country AS k, count(DISTINCT id) AS n FROM app WHERE day BETWEEN ? AND ? GROUP BY 1 ORDER BY 2 DESC LIMIT 40', from, to),
    p('SELECT day, plat AS k, count(*) AS n FROM devices WHERE fresh = 1 AND day >= ? GROUP BY 1, 2', since),
    p('SELECT plat AS k, count(*) AS n, sum(fresh) AS f FROM devices GROUP BY 1'),
    p('SELECT day, asset AS k, n FROM gh'), p("SELECT k, v FROM kv WHERE k IN ('gh_at', 'since')"),
  ]);
  const o = { from, to, today: dayOf(t), yest: y, at: t }; names.forEach((n, i) => o[n] = r[i].results);
  let cost = read(r);
  if (env.SYNC) try { const q = await env.SYNC.prepare('SELECT count(*) AS total, sum(updated > ?) AS d1, sum(updated > ?) AS d7 FROM sync').bind(t - DAY, t - 7 * DAY).all(); o.sync = q.results[0]; cost += read([q]); } catch {}
  return [o, cost];
}
const read = r => r.reduce((n, x) => n + (x.meta?.rows_read || 0), 0);
/** Keeps an answer for a while: the more rows it took to make, the longer. An open page then never uses up the free plan's 5 million rows a day. */
async function kept(env, key, budget, make) {
  const t = Date.now(); try { const c = JSON.parse(await kv(env, key)); if (c.until > t) return c.v; } catch {}
  const [v, cost] = await make(); await put(env, key, JSON.stringify({ until: t + Math.max(50e3, cost / budget * DAY), v })); return v;
}
async function live(env) {
  const t = Date.now();
  const all = await env.DB.batch([
    env.DB.prepare('SELECT count(*) AS n FROM visits WHERE day >= ? AND last > ?').bind(dayOf(t - 5 * 6e4), t - 5 * 6e4),
    env.DB.prepare('SELECT plat AS k, count(DISTINCT id) AS n, count(DISTINCT CASE WHEN playing THEN id END) AS w FROM app WHERE day >= ? AND last > ? GROUP BY 1').bind(dayOf(t - 12 * 6e4), t - 12 * 6e4),
  ]);
  return [{ site: all[0].results[0].n, app: all[1].results }, read(all)];
}

/* ---------- Saeed's private door: a password chosen by Saeed, opened once with a one-time link ---------- */
const kv = async (env, k) => (await env.DB.prepare('SELECT v FROM kv WHERE k = ?').bind(k).first())?.v;
const put = (env, k, v) => env.DB.prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v').bind(k, v).run();
const slow = async (pw, s) => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(s), iterations: 20000 }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']), 256));
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return !d; };
const token = req => /(?:^|; )__Host-vs=([a-f0-9]{48})/.exec(req.headers.get('cookie') || '')?.[1];
async function signedIn(req, env) { const k = token(req); return !!k && !!(await env.DB.prepare('SELECT 1 AS x FROM sessions WHERE h = ? AND until > ?').bind(await sha(k), Date.now()).first()); }
async function enter(env) {
  const k = rnd(), h = new Headers({ location: '/', 'cache-control': 'no-store' });
  await env.DB.prepare('INSERT INTO sessions (h, until) VALUES (?, ?)').bind(await sha(k), Date.now() + 90 * DAY).run();
  h.append('set-cookie', `__Host-vs=${k}; Path=/; Max-Age=7776000; Secure; HttpOnly; SameSite=Strict`);
  h.append('set-cookie', 'vitro_me=1; Domain=vitroplayer.com; Path=/; Max-Age=31536000; Secure; SameSite=Lax'); // the owner's own visits aren't counted
  return new Response(null, { status: 303, headers: h });
}
const SAFE = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY', 'strict-transport-security': 'max-age=31536000', 'x-content-type-options': 'nosniff',
  'content-security-policy': `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src ${SITE}; img-src data: ${SITE}; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'` };
const door = (title, note, act, status = 200) => new Response(`<!DOCTYPE html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="darkreader-lock"><title>آمار ویترو</title><style>@font-face{font-family:V;src:url(${SITE}/assets/vazirmatn-medium.woff2)}*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#070b1f;color:#eef4ff;font:16px/1.8 V,system-ui}form{width:min(380px,90vw);padding:28px;border-radius:22px;background:#0f1638;border:1px solid #26305f}h1{font-size:22px;margin:0 0 6px}p{margin:0 0 18px;color:#aebbd8}input,button{width:100%;font:inherit;border-radius:12px;padding:10px 14px}input{direction:ltr;background:#070b1f;color:#fff;border:1px solid #3b4780;margin-bottom:12px}button{border:0;background:#4fe3ff;color:#04101f;font-weight:700;cursor:pointer}</style><form method="post" action="${act}"><h1>${title}</h1><p>${note}</p><input name="user" value="vitro" autocomplete="username" hidden><input type="password" name="pw" aria-label="رمز" minlength="${act === '/login' ? 1 : 10}" maxlength="200" required autofocus autocomplete="${act === '/login' ? 'current' : 'new'}-password"><button>ورود</button></form></html>`, { status, headers: SAFE });
const say = (text, status) => new Response(text, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const formPw = async req => { const t = await req.text(); return t.length > 2000 ? '' : new URLSearchParams(t).get('pw') || ''; };
const ownForm = (req, u) => req.headers.get('origin') === u.origin;

async function login(req, env, u) {
  if (!ownForm(req, u)) return say('403', 403);
  // Every try is counted before the password is looked at, per address: guesses sent together can't slip through, and a stranger can't lock Saeed out.
  const me = 'fail:' + Math.floor(Date.now() / (15 * 6e4)) + ':' + (await sha(ipOf(req))).slice(0, 20);
  const { v: n } = await env.DB.prepare("INSERT INTO kv (k, v) VALUES (?, '1') ON CONFLICT (k) DO UPDATE SET v = CAST(v AS INTEGER) + 1 RETURNING v").bind(me).first();
  if (Number(n) > 8) return door('کمی صبر کن', 'رمز چند بار اشتباه وارد شد. ۱۵ دقیقه دیگر دوباره امتحان کن.', '/login', 429);
  const saved = await kv(env, 'pw'); if (!saved) return say('Not set up yet', 403);
  const [s, h] = saved.split(':');
  if (!same(await slow(await formPw(req), s), h)) return door('رمز درست نبود', 'دوباره امتحان کن.', '/login', 401);
  await env.DB.prepare('DELETE FROM kv WHERE k = ?').bind(me).run();
  return enter(env);
}
/** /setup/<code>: works once. The code is made by the Worker itself and read from the database (kv, key "setup"). */
async function setup(req, env, u) {
  const code = await kv(env, 'setup'), given = u.pathname.slice(7);
  if (!code || !same(given, code)) return say('این لینک دیگر کار نمی‌کند.', 404);
  if (req.method === 'GET') return door('رمز صفحهٔ آمار', 'یک رمز با دست‌کم ۱۰ حرف انتخاب کن. فقط با این رمز می‌شود آمار را دید.', u.pathname);
  if (!ownForm(req, u)) return say('403', 403);
  const pw = await formPw(req); if (pw.length < 10) return door('رمز کوتاه است', 'دست‌کم ۱۰ حرف لازم است.', u.pathname, 400);
  if (!(await env.DB.prepare("DELETE FROM kv WHERE k = 'setup' AND v = ?").bind(code).run()).meta.changes) return say('این لینک دیگر کار نمی‌کند.', 404);
  const s = rnd(); await put(env, 'pw', s + ':' + await slow(pw, s)); await env.DB.prepare('DELETE FROM sessions').run();
  return enter(env);
}

/* ---------- Messages to the app's users: written on the private page, copied into notices.json by a GitHub Action ---------- */
const news = async env => JSON.parse(await kv(env, 'notices') || '[]');
/** What the Action reads (public, like notices.json itself): only messages that are still running. */
const feed = async env => Response.json({ notices: (await news(env)).filter(n => n.until > Date.now()).map(({ id, title, body, url, until }) => ({ id, title, body, ...(url && { url }), until })) }, { headers: { 'cache-control': 'no-store' } });
const line = (s, n) => cut(s, n + 1).toWellFormed().replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim();
/** {title, body, url} sends a message to everyone; {stop: id} ends one early. */
async function announce(req, env, u) {
  if (!ownForm(req, u)) return say('403', 403);
  const t = await req.text(); let j; try { j = t.length < 6000 && JSON.parse(t); } catch {}
  if (!j) return say('400', 400);
  const all = await news(env), now = Date.now();
  if (j.stop) { for (const n of all) if (n.id === j.stop && n.until > now) n.until = now; }
  else {
    const title = line(j.title, 80).replace(/\n/g, ' '), text = line(j.body, 400), url = cut(j.url, 301).trim();
    let good = true; if (url) try { good = new URL(url).protocol === 'https:' && url.length <= 300 && !/\s/.test(url); } catch { good = false; }
    if (!title || title.length > 80 || text.length > 400 || !good) return say('400', 400);
    if (all.some(n => n.until > now && n.title === title && n.body === text && n.url === url)) return say('409', 409); // a double press
    all.unshift({ id: 'p-' + now.toString(36) + rnd().slice(0, 6), title, body: text, url, at: now, until: now + 7 * DAY });
  }
  await put(env, 'notices', JSON.stringify(all.slice(0, 50)));
  return null;
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), P = u.pathname, post = req.method === 'POST';
    if (u.protocol === 'http:') return new Response(null, { status: 301, headers: { location: 'https://' + u.host + (post ? '/' : P) } });
    try {
      if (post && P === '/v') return await web(req, env);
      if (post && P === '/a') return await app(req, env);
      if (P.startsWith('/setup/') && (post || req.method === 'GET')) return await setup(req, env, u);
      if (post && P === '/login') return await login(req, env, u);
      if (P === '/notices.json') return await feed(env);
      if (P === '/robots.txt') return say('User-agent: *\nDisallow: /\n', 200);
      if (P !== '/' && !P.startsWith('/api/') && P !== '/logout') return say('404', 404);
      if (!(await signedIn(req, env))) return P === '/' ? door('آمار ویترو', 'این صفحه خصوصی است. رمز را وارد کن.', '/login') : say('401', 401);
      if (post && P === '/logout' && ownForm(req, u)) { await env.DB.prepare('DELETE FROM sessions WHERE h = ?').bind(await sha(token(req))).run(); return new Response(null, { status: 303, headers: { location: '/' } }); }
      const json = x => Response.json(x, { headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
      if (P === '/api/notices') { const bad = post ? await announce(req, env, u) : null; return bad || json({ at: Date.now(), notices: await news(env) }); }
      if (P === '/api/live') return json(await kept(env, 'keep:live', 1e6, () => live(env)));
      if (P === '/api/stats') {
        if (Date.now() - Number(await kv(env, 'gh_at') || 0) > 10 * 6e4) ctx.waitUntil(downloads(env).catch(e => console.log(String(e))));
        const g = u.searchParams.get('range'), range = g === 'today' || g === 'yesterday' ? g : String(Math.min(365, Math.max(1, parseInt(g) || 30)));
        return json(await kept(env, 'keep:' + range, 2.5e6, () => numbers(env, range)));
      }
      if (P === '/') { const r = await fetch(PAGE, { cf: { cacheTtl: 120 } }); return r.ok ? new Response(r.body, { headers: SAFE }) : say('صفحهٔ آمار الان باز نشد. چند دقیقه دیگر دوباره امتحان کن.', 502); }
      return say('404', 404);
    } catch (e) { console.log(String(e)); return post && (P === '/v' || P === '/a') ? done(503) : say('500', 500); }
  },
  async scheduled(ev, env) {
    const t = Date.now();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM kv WHERE k LIKE 'salt:%' AND k < ?").bind('salt:' + dayOf(t - DAY)),
      env.DB.prepare("DELETE FROM kv WHERE k = 'fails' OR (k LIKE 'fail:%' AND k < ?)").bind('fail:' + (Math.floor(t / (15 * 6e4)) - 1)),
      env.DB.prepare('DELETE FROM sessions WHERE until < ?').bind(t),
      env.DB.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES ('since', ?)").bind(dayOf(t)),
      env.DB.prepare("INSERT INTO kv (k, v) SELECT 'setup', ? WHERE NOT EXISTS (SELECT 1 FROM kv WHERE k IN ('setup', 'pw'))").bind(rnd()),
    ]);
    await downloads(env);
  },
};
