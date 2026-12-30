"""Turns the short lang_*.py files into the layout of texts.py and lists all languages in menu order.

A lang_*.py file holds D = dict(...) with, in this order:
ui: skip, download link, language, home, play page, stop, back to TV, sections | hero: headline (two lines), line above, live, version
dls: Android TV, Android, Windows | sec: try, install, questions | remote: previous, play all, next, power, subtitle of the section | short: names on its seven buttons
feats: weak internet, voice, 6-digit code, sync, player, home, languages | js, keys: labels and messages of the television
"""
from texts import T as BASE

FE = ["net", "voice", "code", "sync", "player", "home", "lang"]
KEYS = ["play", "pause", "prev", "next", "snd", "weak", "cc", "pip", "pipx", "swap", "fs", "seek", "chs"]
DEV = ["tv", "phone", "win"]


def full(code, d):
    en = BASE["en"]; u = d["ui"]; h = d["hero"]; s = d["sec"]; js = d["js"]
    zipped = lambda keys, vals: dict(zip(keys, vals, strict=True))
    return dict(
        dir="rtl" if code == "ar" else "ltr", loc=d["loc"], path=code + "/", up="../", name=d["name"], title=d["title"], desc=d["desc"],
        **zipped(["skip", "dlk", "lang", "home", "play_page", "stop_page", "back_tv", "secs"], u),
        menu=list(zip(["features", "download", "guide", "faq"], d["menu"], strict=True)),
        **zipped(["h1", "h1s", "live", "ver"], h), dls=zipped(DEV, d["dls"]), sec=dict(f=(s[0][0], d["remote"][4]), d=s[1], q=s[2]), remote=d["remote"][:4], keys=d["short"],
        feats=zipped(FE, d["feats"]), **zipped(["slow", "fast", "spd"], d["speed"]), chips=d["chips"], hm=d["hm"],
        ch=[dict(e, n=n, d=x, cc=cc) for e, (n, x, cc) in zip(en["ch"], d["ch"], strict=True)],
        js=dict(pn=js[0], mbps=js[1], load=js[2:4], weak=js[4:], say=[list(x) for x in d["say"]], k=zipped(KEYS, d["keys"])),
        get={k: dict(h=a, p=p, s=st, b=b) for k, (a, p, st, b) in zip(DEV, d["get"], strict=True)}, gh=d["gh"], gb=d["gb"],
        guides={k: dict(i=g["i"], h=a, s=s1, lead=l, body=body) for (k, g), (a, s1, l, body) in zip(en["guides"].items(), d["guides"], strict=True)},
        naviru=d["naviru"], **zipped(["foot", "only", "made"], d["foot"]), faq=d["faq"])


def shape(x):
    """The structure without the words, to catch a forgotten text."""
    if isinstance(x, dict):
        return {k: shape(v) for k, v in x.items()}
    return [shape(v) for v in x] if isinstance(x, (list, tuple)) else "s"


T = {"fa": dict(BASE["fa"], name="فارسی"), "en": dict(BASE["en"], name="English")}
for _c in ["tr", "ar", "ru", "es", "fr", "de", "it", "pt"]:
    T[_c] = full(_c, __import__("lang_" + _c).D)
    for _k, _v in BASE["en"].items():
        if _k != "other":
            assert shape(T[_c][_k]) == shape(_v), (_c, _k, shape(T[_c][_k]), shape(_v))
