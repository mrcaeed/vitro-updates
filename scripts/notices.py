"""Copies the messages written on stats.vitroplayer.com into notices.json, which the apps read.
Ids starting with "p-" belong to the page; every other entry was added by hand and is kept."""
import json, time, urllib.request
req = urllib.request.Request("https://stats.vitroplayer.com/notices.json", headers={"User-Agent": "vitro-notices"})
with urllib.request.urlopen(req, timeout=20) as r:
    got = json.loads(r.read(200_000))["notices"]
page = []
for n in got:
    i, title, body, url, until = (n.get(k) or "" for k in ("id", "title", "body", "url", "until"))
    ok = all(isinstance(x, str) for x in (i, title, body, url)) and isinstance(until, int)
    if not ok or not i.startswith("p-") or not title or len(title) > 80 or len(body) > 400 or len(url) > 300 or (url and not url.startswith("https://")):
        continue
    page.append({"id": i, "title": title, "body": body, **({"url": url} if url else {}), "until": until})
with open("notices.json", encoding="utf-8") as f:
    old = json.load(f)["notices"]
now = time.time() * 1000
new = page + [n for n in old if not n["id"].startswith("p-") and (not n.get("until") or n["until"] > now)]
if new != old:
    with open("notices.json", "w", encoding="utf-8") as f:
        json.dump({"notices": new}, f, ensure_ascii=False, indent=1); f.write("\n")
