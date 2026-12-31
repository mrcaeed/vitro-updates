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
    ("soccer/ita.1", "Serie A", 7, ["serie", "bein"]),
    ("soccer/ger.1", "Bundesliga", 7, ["bundesliga", "sky"]),
    ("soccer/fra.1", "Ligue 1", 6, ["ligue", "bein"]),
    ("soccer/uefa.europa", "Europa League", 6, ["europa", "bein"]),
    ("soccer/afc.champions", "AFC Champions League", 7, ["afc", "varzesh", "ورزش"]),
    ("soccer/eng.fa", "FA Cup", 7, ["fa cup", "bein", "sky"]),
    ("soccer/eng.league_cup", "League Cup", 6, ["carabao", "sky"]),
    ("soccer/esp.copa_del_rey", "Copa del Rey", 6, ["copa", "bein"]),
    ("soccer/ita.coppa_italia", "Coppa Italia", 5, ["coppa", "bein"]),
    ("soccer/uefa.europa.conf", "Conference League", 5, ["conference", "bein"]),
    ("soccer/tur.1", "Süper Lig", 6, ["super lig", "bein", "trt", "turk"]),
    ("soccer/ksa.1", "Saudi Pro League", 6, ["saudi", "ssc", "roshn"]),
    ("soccer/irn.1", "Persian Gulf Pro League", 8, ["varzesh", "ورزش", "iran"]),
    ("soccer/uae.1", "UAE Pro League", 4, ["abu dhabi", "dubai"]),
    ("soccer/qat.1", "Qatar Stars League", 4, ["alkass", "kass"]),
    ("soccer/por.1", "Liga Portugal", 5, ["sport tv", "benfica"]),
    ("soccer/ned.1", "Eredivisie", 4, ["eredivisie", "ziggo", "espn"]),
    ("soccer/sco.1", "Scottish Premiership", 3, ["sky", "scot"]),
    ("soccer/bel.1", "Belgian Pro League", 3, ["belg"]),
    ("soccer/eng.2", "Championship", 3, ["sky", "championship"]),
    ("soccer/caf.nations", "Africa Cup of Nations", 6, ["africa", "bein", "can"]),
    ("soccer/afc.asian.cup", "AFC Asian Cup", 8, ["asian cup", "varzesh", "ورزش"]),
    ("soccer/fifa.friendly", "Friendly", 3, ["friendly"]),
    ("basketball/nba", "NBA", 3, ["nba", "basket"]),
    ("basketball/euroleague", "EuroLeague", 2, ["euroleague", "basket"]),
    ("football/nfl", "NFL", 2, ["nfl"]),
    ("hockey/nhl", "NHL", 1, ["nhl"]),
]

# Who shows each competition around the world (rights holders, as channel names usually appear in IPTV
# lists). Vitro only shows the ones it finds in the user's own live list, and checks the channel guide too.
TV = {
    "World Cup": ["beIN Sports", "IRIB Varzesh", "IRIB 3", "BBC One", "ITV", "FOX", "Telemundo", "TRT"],
    "Champions League": ["beIN Sports", "TNT Sports", "Canal+", "Sky Sport", "Movistar", "Amazon Prime", "CBS Sports", "Paramount+"],
    "Premier League": ["beIN Sports", "Sky Sports", "TNT Sports", "Canal+", "SuperSport", "NBC", "Peacock", "DAZN"],
    "La Liga": ["beIN Sports", "Movistar", "DAZN", "Premier Sports", "ESPN"],
    "Serie A": ["beIN Sports", "DAZN", "Sky Sport", "TNT Sports", "Abu Dhabi Sports"],
    "Bundesliga": ["Sky Sport", "DAZN", "Sky Sports", "ESPN"],
    "Ligue 1": ["beIN Sports", "Ligue 1+", "DAZN"],
    "Europa League": ["beIN Sports", "TNT Sports", "Canal+", "RTL", "Sky Sport"],
    "Conference League": ["beIN Sports", "TNT Sports", "Canal+", "Sky Sport"],
    "AFC Champions League": ["SSC", "Thmanyah", "IRIB Varzesh", "Abu Dhabi Sports"],
    "AFC Asian Cup": ["beIN Sports", "IRIB Varzesh", "IRIB 3", "SSC"],
    "FA Cup": ["BBC One", "TNT Sports", "beIN Sports"],
    "League Cup": ["Sky Sports", "beIN Sports"],
    "Copa del Rey": ["beIN Sports", "Movistar", "RTVE"],
    "Coppa Italia": ["Mediaset", "Italia 1", "beIN Sports"],
    "Süper Lig": ["beIN Sports", "TRT Spor"],
    "Saudi Pro League": ["SSC", "Thmanyah"],
    "Persian Gulf Pro League": ["IRIB Varzesh", "IRIB 3", "IRIB Navad"],
    "UAE Pro League": ["Abu Dhabi Sports", "Dubai Sports"],
    "Qatar Stars League": ["Alkass"],
    "Liga Portugal": ["Sport TV", "BTV", "DAZN"],
    "Eredivisie": ["ESPN", "Ziggo Sport"],
    "Scottish Premiership": ["Sky Sports", "Premier Sports"],
    "Championship": ["Sky Sports"],
    "Africa Cup of Nations": ["beIN Sports", "SuperSport", "Canal+"],
    "NBA": ["NBA TV", "ESPN", "TNT", "beIN Sports"],
    "EuroLeague": ["DAZN", "Sky Sport"],
    "NFL": ["NFL Network", "DAZN", "Sky Sports", "ESPN", "FOX", "CBS"],
    "NHL": ["NHL Network", "Sportsnet", "TSN", "ESPN"],
}

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)

def ms(iso):
    return int(datetime.datetime.fromisoformat(iso.replace("Z", "+00:00")).timestamp() * 1000)

now = datetime.datetime.now(datetime.timezone.utc)
days = sorted({(now + datetime.timedelta(hours=h)).strftime("%Y%m%d") for h in (-8, 0, 16)})
out, seen, src = [], set(), {}
for path, name, weight, kw in LEAGUES:
    for d in days:
        try:
            data = get(f"https://site.api.espn.com/apis/site/v2/sports/{path}/scoreboard?dates={d}")
        except Exception as e:
            print("skip", path, d, e); src[path + "@" + d] = "err"; continue
        print(path, d, len(data.get("events", []))); src[path + "@" + d] = len(data.get("events", []))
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
            tv = []
            for b in comp.get("broadcasts", []) or []:
                tv += [n for n in b.get("names", []) if n]
            for g in comp.get("geoBroadcasts", []) or []:
                n = (g.get("media") or {}).get("shortName")
                if n: tv.append(n)
            tv = list(dict.fromkeys(tv + TV.get(name, [])))
            out.append({"tv": tv, "league": name, "state": state, "detail": detail, "start": start,
                        "home": teams["home"], "away": teams["away"], "weight": weight, "keywords": kw})
        time.sleep(0.3)

out.sort(key=lambda m: ({"in": 0, "pre": 1}.get(m["state"], 2), -m["weight"], m["start"]))
data = json.dumps({"updatedAt": int(time.time() * 1000), "matches": out[:80], "sources": src}, ensure_ascii=False, separators=(",", ":")).encode("utf-8")  # fails here, before the file is emptied
with open("scores.json", "wb") as f:
    f.write(data)
print(len(out), "matches")
