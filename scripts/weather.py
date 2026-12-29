"""Weather for the cities in Vitro's picker, from Open-Meteo, written to weather.json.
Served through Vitro's mirrors, because api.open-meteo.com doesn't answer on many Iranian home connections."""
import json, time, urllib.parse, urllib.request

CITIES = ["Tehran", "Mashhad", "Isfahan", "Karaj", "Shiraz", "Tabriz", "Qom", "Ahvaz", "Kermanshah", "Urmia", "Rasht",
          "Zahedan", "Kerman", "Hamadan", "Yazd", "Ardabil", "Bandar Abbas", "Arak", "Zanjan", "Sanandaj", "Qazvin",
          "Khorramabad", "Gorgan", "Sari", "Bushehr", "Birjand", "Ilam", "Semnan", "Yasuj", "Shahrekord", "Bojnurd", "Kish",
          "Dubai", "Istanbul", "London", "Toronto", "Los Angeles", "Berlin", "Paris", "Stockholm", "Sydney", "Vancouver"]

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "vitro-weather/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())

coords = []
for c in CITIES:
    try:
        g = get("https://geocoding-api.open-meteo.com/v1/search?count=1&name=" + urllib.parse.quote(c))["results"][0]
        coords.append((c, g["latitude"], g["longitude"]))
    except Exception as e:
        print("geo failed", c, e)
    time.sleep(0.2)

out = {}
for i in range(0, len(coords), 20):
    part = coords[i:i + 20]
    url = ("https://api.open-meteo.com/v1/forecast?latitude=" + ",".join(str(p[1]) for p in part) +
           "&longitude=" + ",".join(str(p[2]) for p in part) +
           "&current=temperature_2m,weather_code&daily=temperature_2m_max&timezone=auto&forecast_days=4")
    data = get(url)
    if isinstance(data, dict): data = [data]
    for (name, _, _), d in zip(part, data):
        out[name.lower()] = {"temp": round(d["current"]["temperature_2m"]), "code": d["current"]["weather_code"],
                             "max": [round(x) for x in d["daily"]["temperature_2m_max"]]}

with open("weather.json", "w", encoding="utf-8") as f:
    json.dump({"updatedAt": int(time.time() * 1000), "cities": out}, f, separators=(",", ":"))
print(len(out), "cities")
