#!/usr/bin/env python3
"""Tells Bing and the other IndexNow search engines which pages changed, once the site really serves them.
Pages with today's <lastmod> are sent; `announce.py all` sends every page. Also checks that no crawler is turned away."""
import datetime, json, re, sys, time, urllib.error, urllib.request

SITE = "https://vitroplayer.com/"
KEY = "fc5186c72f91a099dada7b737c2f0cb3"
BOTS = ["Googlebot/2.1", "bingbot/2.0", "OAI-SearchBot/1.4", "ChatGPT-User/1.0", "GPTBot/1.4", "PerplexityBot/1.0", "ClaudeBot/1.0"]


def get(url, agent="vitro-site-check"):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": agent, "Cache-Control": "no-cache"}), timeout=30)


want = open("docs/sitemap.xml").read()
for i in range(40):
    try:
        if get(f"{SITE}sitemap.xml?t={time.time():.0f}").read().decode() == want:
            break
    except OSError as x:
        print(x)
    time.sleep(20)
else:
    sys.exit("The new sitemap is not live after 13 minutes")

pages = re.findall(r"<loc>(.*?)</loc><lastmod>(.*?)</lastmod>", want)
bad = []
for u, _ in pages:
    try:
        get(u).read()
    except OSError as x:
        bad.append(f"{u}: {x}")
for b in BOTS:
    for u in (SITE, SITE + "robots.txt", SITE + "en/about/"):
        try:
            get(u, f"Mozilla/5.0 (compatible; {b})").read()
        except OSError as x:
            bad.append(f"{b} {u}: {x}")
print(f"{len(pages)} pages and {len(BOTS)} crawler names checked, problems: {bad or 'none'}")

today = datetime.datetime.now(datetime.timezone.utc).date().isoformat()
urls = [u for u, d in pages if d == today or "all" in sys.argv]
if urls:
    body = json.dumps({"host": "vitroplayer.com", "key": KEY, "keyLocation": f"{SITE}{KEY}.txt", "urlList": urls}).encode()
    try:
        r = urllib.request.urlopen(urllib.request.Request("https://api.indexnow.org/indexnow", body, {"Content-Type": "application/json; charset=utf-8"}), timeout=30)
        print(f"IndexNow took {len(urls)} pages: {r.status}")
    except urllib.error.HTTPError as x:
        sys.exit(f"IndexNow: {x.code} {x.read()[:300]}")
sys.exit(1 if bad else 0)
