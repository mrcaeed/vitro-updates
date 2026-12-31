# Vitro: free IPTV player for Android, Android TV and Windows

Vitro plays your own Xtream Codes or M3U list on a TV, phone or computer. It is free and contains no channels or subscriptions. Website: **[vitroplayer.com](https://vitroplayer.com/en/)** · [What is Vitro?](https://vitroplayer.com/en/about/) · [How to install it on Android TV](https://vitroplayer.com/en/guide/android-tv/)

This public repo holds the app's installers, its small config files and the website. The app's source code is private.

- **Download (latest):** [Android APK](https://raw.githubusercontent.com/mrcaeed/vitro-updates/files/Vitro.apk) · [Windows installer](https://github.com/mrcaeed/vitro-updates/releases/latest/download/Vitro-Setup.exe) (the in-app updater downloads it in parts from the `files` branch)
- `update.json`: written automatically by the build; the apps read it to offer in-app updates.
- `notices.json`: push notifications to all apps. Add an item with a new unique `id`.
- `partners.json`: the "خرید اکانت" page.
- `mirrors.json`: other places the apps look for these files if GitHub is blocked.

Edit the json files right here on github.com (pencil icon → Commit). Apps pick changes up within a few hours.
- `featured.json`: our own sections shown first in Live / Movies / Series (only content we own or may share). Example:
  ```json
  { "categories": [
      { "id": "vitro-live", "name": "ویژه Vitro", "kind": "LIVE",
        "items": [ { "id": "1", "name": "Channel name", "url": "https://.../live.m3u8", "image": "https://.../logo.png" } ] },
      { "id": "vitro-movies", "name": "فیلم‌های ویژه", "kind": "MOVIE", "m3u": "https://.../list.m3u" }
  ] }
  ```
- `web/`: the Vitro web test page for iPhone (a Cloudflare Worker, free plan). `npm run dev` in that folder runs it, `npm test` checks it. The Worker relays only an account's lists, never video, and keeps no logs.

## Website

`docs/` is the website (Persian at `/`, nine more languages at `/en/`, `/tr/` ...), served by GitHub Pages. Do not edit it directly: change the texts in `site/texts.py` (Persian, English) and `site/lang_*.py`, then run `python3 site/build.py`.
The football on the television is free-licence Mixkit footage (`site/media.sh` rebuilds it); the film and series clips are our own 3D scenes.
The download buttons point at the newest release, which `.github/workflows/release.yml` makes from every new `update.json`.
Three more pages (what Vitro is, Windows, player comparison) live in `site/pages.py`. `site/dates.json` remembers when each page last changed; commit it with `docs/`.
When the site changes, `.github/workflows/announce.yml` checks that it is live and tells Bing and other IndexNow search engines. Google reads the sitemap.
