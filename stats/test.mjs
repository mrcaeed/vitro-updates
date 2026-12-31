// node stats/test.mjs   (needs miniflare: npm i miniflare@4)
import { Miniflare, Response as R } from 'miniflare';
import fs from 'node:fs'; import assert from 'node:assert/strict';
const dir = new URL('.', import.meta.url).pathname; let count = 5;
const mf = new Miniflare({ modules: true, script: fs.readFileSync(dir + 'worker.js', 'utf8'), compatibilityDate: '2026-08-01', d1Databases: { DB: 'a', SYNC: 'b' },
  outboundService: q => q.url.includes('api.github.com') ? R.json([{ tag_name: 'v7.30', assets: [{ name: 'Vitro.apk', download_count: count }, { name: 'Vitro-Setup.exe', download_count: 3 }] }]) : new R('<h1>page</h1>') });
const db = await mf.getD1Database('DB'), sy = await mf.getD1Database('SYNC');
for (const l of fs.readFileSync(dir + 'schema.sql', 'utf8').split('\n')) if (l.startsWith('CREATE')) await db.prepare(l).run();
await sy.prepare('CREATE TABLE sync (id TEXT PRIMARY KEY, data TEXT, updated INTEGER)').run(); await sy.prepare("INSERT INTO sync VALUES ('x','',?)").bind(Date.now()).run();
const B = 'https://stats.vitroplayer.com', O = 'https://vitroplayer.com';
const go = (p, o = {}) => mf.dispatchFetch(B + p, { redirect: 'manual', ...o });
const WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36', PH = 'Mozilla/5.0 (Linux; Android 15; Pixel) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36', TV = 'Mozilla/5.0 (Linux; Android 9; MIBOX4 TV) AppleWebKit/537.36 Chrome/120 Safari/537.36';
const hit = (b, ua = WIN, ip = '1.1.1.1', origin = O) => go('/v', { method: 'POST', body: JSON.stringify(b), headers: { origin, 'user-agent': ua, 'cf-connecting-ip': ip } });
assert.equal((await hit({ p: '/', r: 'https://chatgpt.com/', l: 'fa' })).status, 204);
await hit({ p: '/en/', r: O + '/' }); await hit({ d: 'win' }); await hit({ d: 'win' });
await hit({ p: '/', r: 'https://www.google.com/' }, PH, '2.2.2.2'); await hit({ p: '/', r: '', f: 'telegram' }, TV, '3.3.3.3'); await hit({ p: '/', r: 'https://blog.example.ir/a/b?q=secret' }, PH, '4.4.4.4');
await hit({ p: '/', r: '' }, 'Mozilla/5.0 (compatible; GPTBot/1.2)', '5.5.5.5');
assert.equal((await hit({ p: '/' }, WIN, '9', 'https://evil.example')).status, 403); assert.equal((await hit({ p: '/<script>' })).status, 400);
const ap = b => go('/a', { method: 'POST', body: JSON.stringify(b) }), id = 'a'.repeat(32);
assert.equal((await ap({ id, p: 'tv', v: '7.31', on: true, m: 10, fresh: true })).status, 204); await ap({ id, p: 'tv', v: '7.31', on: true, m: 99 }); await ap({ id: 'b'.repeat(32), p: 'desktop', v: '7.31', on: false, m: 0 });
assert.equal((await ap({ id: 'x', p: 'tv', v: '1' })).status, 400);
const w = await mf.getWorker(); await w.scheduled({ cron: '7 * * * *' }); count = 9; await w.scheduled({ cron: '7 * * * *' });
// the door
assert.equal((await go('/api/stats')).status, 401); assert.match(await (await go('/')).text(), /خصوصی/);
const code = (await db.prepare("SELECT v FROM kv WHERE k='setup'").first()).v;
assert.equal((await go('/setup/nope')).status, 404); assert.equal((await go('/setup/' + code)).status, 200);
const form = (p, pw, origin = B) => go(p, { method: 'POST', body: 'pw=' + pw, headers: { origin, 'content-type': 'application/x-www-form-urlencoded' } });
assert.equal((await form('/setup/' + code, 'short')).status, 400); assert.equal((await form('/setup/' + code, 'long-enough-pw', 'https://evil.example')).status, 403);
const ok = await form('/setup/' + code, 'long-enough-pw'); assert.equal(ok.status, 303);
assert.equal((await form('/setup/' + code, 'another-password')).status, 404); await w.scheduled({}); assert.equal(await db.prepare("SELECT v FROM kv WHERE k='setup'").first(), null);
assert.equal((await form('/login', 'wrong')).status, 401); const lg = await form('/login', 'long-enough-pw'); assert.equal(lg.status, 303);
const cookie = lg.headers.getSetCookie()[0].split(';')[0], H = { headers: { cookie } };
assert.equal(await (await go('/', H)).text(), '<h1>page</h1>');
const s = await (await go('/api/stats?range=7', H)).json(), m = a => Object.fromEntries(a.map(x => [x.k, x.n]));
if (process.argv[2]) console.log(JSON.stringify(s, null, 1));
assert.deepEqual(m(s.src), { chatgpt: 1, google: 1, telegram: 1, 'blog.example.ir': 1 }); assert.equal(s.daily[0].n, 4); assert.equal(s.daily[0].v, 5);
assert.deepEqual(m(s.dev), { desktop: 1, phone: 2, tv: 1 }); assert.ok(!JSON.stringify(s).includes('secret')); assert.deepEqual(m(s.clicks), { win: 1 }); assert.deepEqual(m(s.clickSrc), { chatgpt: 1 });
assert.deepEqual(s.gh.map(x => [x.day === 'before', x.k, x.n]).sort(), [[false, 'Vitro.apk', 4], [true, 'Vitro-Setup.exe', 3], [true, 'Vitro.apk', 5]]);
assert.equal(s.appDaily.find(x => x.k === 'tv').m, 25); assert.deepEqual(m(s.installs), { tv: 1 }); assert.equal(s.sync.total, 1);
const L = await (await go('/api/live', H)).json(); assert.equal(L.site, 4); assert.equal(L.app.find(x => x.k === 'tv').w, 1);
// messages to the app's users
const tell = (b, h = { cookie, origin: B }) => go('/api/notices', { method: 'POST', body: JSON.stringify(b), headers: h }), feed = async () => (await (await go('/notices.json')).json()).notices;
assert.deepEqual(await feed(), []); assert.equal((await tell({ title: 'x' }, { origin: B })).status, 401); assert.equal((await tell({ title: 'x' }, { cookie, origin: 'https://evil.example' })).status, 403);
for (const b of [{ title: ' ' }, { title: 'x'.repeat(81) }, { title: 'x', body: 'y'.repeat(401) }, { title: 'x', url: 'http://a.b' }, { title: 'x', url: 'javascript:alert(1)' }]) assert.equal((await tell(b)).status, 400);
const sent = await (await tell({ title: 'سلام', body: 'خط ۱\nخط ۲', url: 'https://vitroplayer.com/' })).json(); assert.equal(sent.notices.length, 1); assert.equal((await tell({ title: 'سلام', body: 'خط ۱\nخط ۲', url: 'https://vitroplayer.com/' })).status, 409);
const f1 = await feed(); assert.deepEqual(Object.keys(f1[0]), ['id', 'title', 'body', 'url', 'until']); assert.equal(f1[0].body, 'خط ۱\nخط ۲');
await tell({ stop: f1[0].id }); assert.deepEqual(await feed(), []); assert.equal((await (await go('/api/notices', H)).json()).notices.length, 1);
assert.equal((await tell({ title: 'half \ud83d' })).status, 200); assert.ok(!(await feed())[0].title.includes('\ud83d')); // half an emoji can't break notices.json
// guesses: 8 per address, also when sent together; another address still gets in
const from = (pw, ip) => go('/login', { method: 'POST', body: 'pw=' + pw, headers: { origin: B, 'content-type': 'application/x-www-form-urlencoded', 'cf-connecting-ip': ip } });
const burst = (await Promise.all(Array.from({ length: 60 }, () => from('wrong', '7.7.7.7')))).map(r => r.status); assert.equal(burst.filter(x => x === 401).length, 8); assert.equal(burst.filter(x => x === 429).length, 52);
assert.equal((await from('long-enough-pw', '7.7.7.7')).status, 429); assert.equal((await from('long-enough-pw', '8.8.8.8')).status, 303);
const plain = await mf.dispatchFetch('http://stats.vitroplayer.com/login', { method: 'POST', redirect: 'manual', body: 'pw=x' }); assert.equal(plain.status, 301); assert.equal(plain.headers.get('location'), B + '/');
// a flood from one address stops costing writes; junk types are refused; an open page reads the kept answer
const many = []; for (let i = 0; i < 320; i++) many.push((await hit({ p: '/' }, WIN + i, '6.6.6.6')).status); assert.equal(many.filter(x => x === 204).length, 300); assert.equal((await hit({ p: '/' }, WIN, '6.6.6.7')).status, 204);
assert.equal((await ap({ id: [id], p: 'tv', v: '7.31' })).status, 400); assert.equal((await ap({ id, p: 'tv', v: [7.31] })).status, 400);
assert.equal((await (await go('/api/live', H)).json()).site, 4);
assert.equal((await (await go('/api/stats?range=yesterday', H)).json()).src.length, 0); assert.equal((await (await go('/api/stats?range=today', H)).json()).src.length, 5);
console.log('all good'); await mf.dispose();
