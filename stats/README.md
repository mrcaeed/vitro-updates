# Statistics (stats.vitroplayer.com)

`worker.js` is the Cloudflare Worker **vitro-stats** (free plan), pasted into the dashboard editor: paste it again after a change.
`page.html` is the private page; the Worker reads it from `main`, so a change goes live a few minutes after merging.
`schema.sql` creates the D1 database. `../site/stats.js` counts views on the website.

- Bindings: `DB` = D1 vitro-stats, `SYNC` = D1 vitro-sync (only counted). Cron: every 10 minutes. Custom domain: stats.vitroplayer.com.
- New password: in the D1 console run `DELETE FROM kv WHERE k = 'pw'`; within ten minutes the Worker writes a one-time code to `kv` (key `setup`), used once at `/setup/<code>`.
- Tag links you share (`vitroplayer.com/?from=telegram`) to see them as their own source.
- Test: `npm i miniflare@4` anywhere above this folder, then `node stats/test.mjs`.
- Messages to app users: written on the private page (kv, key `notices`), served at `/notices.json`. `.github/workflows/notices.yml` copies them into `/notices.json` of this repository every few minutes, which is what the apps read. Ids starting with `p-` belong to the page; entries with any other id can be added to that file by hand and are kept.
