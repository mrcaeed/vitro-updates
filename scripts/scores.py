"""Builds scores.json (today's important games) from ESPN's public scoreboard.

Runs in GitHub Actions on a schedule, so Vitro users never contact ESPN directly:
the app reads scores.json from the same mirrors as update.json.
"""
import json, time, urllib.request, datetime

LEAGUES = [  # (espn path, display name, weight, extra channel keywords)
    ("soccer/fifa.world", "World Cup", 10, ["world cup", "جام جهانی"]),
    ("soccer/uefa.champions", "Champions League", 10, ["champions", "bein"]),
    ("soccer/eng.1", "Premier League", 9, ["premier", "bein", "sky"]),
    ("soccer/esp.1", "La Liga", 9, ["laliga", "la liga", "bein"]),
    ("soccer/irn.1", "Iran Pro League", 8, ["varzesh", "ورزش", "irib"]),
    ("soccer/ita.1", "Serie A", 7, ["serie", "bein"]),
    ("soccer/ger.1", "Bundesliga", 7, ["bundesliga", "sky"]),
    ("soccer/fra.1", "Ligue 1", 6, ["ligue", "bein"]),
    ("soccer/uefa.europa", "Europa League", 6, ["europa", "bein"]),
    ("soccer/afc.champions", "AFC Champions League", 7, ["afc", "varzesh", "ورزش"]),
    ("basketball/nba", "NBA", 3, ["nba", "basket"]),
]

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)

def ms(iso):
    return int(datetime.datetime.fromisoformat(iso.replace("Z", "+00:00")).timestamp() * 1000)

now = datetime.datetime.now(datetime.timezone.utc)
days = sorted({(now + datetime.timedelta(hours=h)).strftime("%Y%m%d") for h in (-8, 0, 16)})
out, seen = [], set()
for path, name, weight, kw in LEAGUES:
    for d in days:
        try:
            data = get(f"https://site.api.espn.com/apis/site/v2/sports/{path}/scoreboard?dates={d}")
        except Exception as e:
            print("skip", path, d, e); continue
        for ev in data.get("events", []):
            if ev["id"] in seen: continue
            seen.add(ev["id"])
            comp = ev["competitions"][0]
            st = comp.get("status") or ev.get("status") or {}
            state = st.get("type", {}).get("state", "pre")
            detail = st.get("displayClock", "") if state == "in" else st.get("type", {}).get("shortDetail", "")
            if state == "in" and st.get("type", {}).get("shortDetail", "").upper() in ("HT", "HALFTIME"): detail = "HT"
            if state == "post": detail = "FT"
            teams = {}
            for c in comp["competitors"]:
                t = c.get("team", {})
                teams[c.get("homeAway", "home")] = {
                    "name": t.get("shortDisplayName") or t.get("displayName", ""),
                    "abbr": t.get("abbreviation", ""),
                    "color": t.get("color", ""),
                    "score": str(c.get("score", "")),
                }
            if "home" not in teams or "away" not in teams: continue
            start = ms(ev["date"])
            if not (now.timestamp() * 1000 - 20 * 3600e3 < start < now.timestamp() * 1000 + 30 * 3600e3): continue
            out.append({"league": name, "state": state, "detail": detail, "start": start,
                        "home": teams["home"], "away": teams["away"], "weight": weight, "keywords": kw})
        time.sleep(0.3)

out.sort(key=lambda m: ({"in": 0, "pre": 1}.get(m["state"], 2), -m["weight"], m["start"]))
with open("scores.json", "w", encoding="utf-8") as f:
    json.dump({"updatedAt": int(time.time() * 1000), "matches": out[:40]}, f, ensure_ascii=False, separators=(",", ":"))
print(len(out), "matches")
