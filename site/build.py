#!/usr/bin/env python3
"""Builds the Vitro website into docs/ (Persian at /, the others at /en/, /tr/ ...).

Persian and English texts live in texts.py, the others in lang_*.py, the look in style.css, the television in app.js.
Run:  python3 site/build.py            the real site
      python3 site/build.py DIR        a copy that opens from plain files (links end in index.html)
"""
import datetime, hashlib, html, json, os, pathlib, re, shutil, sys
from langs import T
from pages import P, SLUG, LINKS

SITE = "https://vitroplayer.com/"
VERSION = json.loads((pathlib.Path(__file__).parent.parent / "update.json").read_text())["versionName"]  # release.yml rebuilds the site for every new version
DL = "https://github.com/mrcaeed/vitro-updates/releases/latest/download/"
NAVIRU = "https://naviruvpn.com/vitro?ref=vitro_landing"
FILES = {"tv": "Vitro.apk", "phone": "Vitro.apk", "win": "Vitro-Setup.exe"}
ICONS = {"tv": "tv", "phone": "and", "win": "win"}
CLIPS = ["night", "dusk", "day", "space", "desert"]

HERE = pathlib.Path(__file__).parent
DOCS = HERE.parent / "docs"
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else DOCS
IX = "index.html" if OUT != DOCS else ""
e = html.escape


def ver(f):
    """Short content hash, so browsers never keep an old style or script."""
    return hashlib.sha1((HERE / f).read_bytes() + b"1").hexdigest()[:8]


def armour(css):
    """Dark-mode extensions repaint pages with important rules (black boxes on hover, dull text). Marking every colour as important and lifting every selector keeps ours."""
    keep = []
    css = re.sub(r"@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}", lambda m: keep.append(m[0]) or f"@@{len(keep) - 1}@@", css)
    css = re.sub(r"([{;]\s*(?:color|background|background-color|-webkit-background-clip|background-clip|background-size|background-position|background-repeat)\s*:)([^;}!]+)(?=[;}])", r"\1\2!important", css)
    css = "body *,body ::before,body ::after{color:inherit!important;background-color:transparent!important}\n" + css
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)

    def lift(m):
        # an id that is never on the page lifts every rule above the extension's own important rules, all by the same amount
        if m[2].lstrip().startswith(("@", "from", "to")):
            return m[0]
        parts = [x.strip() for x in re.split(r",(?![^(]*\))", m[2])]
        return m[1] + ",".join(re.sub(r"^(\*|[a-zA-Z][\w-]*)?", r"\g<0>:not(#_)", x, count=1) for x in parts) + "{"

    css = re.sub(r"(^|[{};]|@@)(\s*[^{};@]+)\{", lift, css)
    return re.sub(r"@@(\d+)@@", lambda m: keep[int(m[1])], css)


def asset(f):
    return f + (f"?v={ver(f)}" if OUT == DOCS else "")


def use(i):
    return f'<svg aria-hidden="true"><use href="#{i if i == "mark" else "i-" + i}"/></svg>'


def j(x):
    return json.dumps(x, ensure_ascii=False).replace("<", "\\u003c")


def fa(t, x):
    return str(x).translate(str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")) if t["loc"] == "fa_IR" else str(x)


# once per visit, only at the top of the front page, never for people who ask for less motion
NEXT = bool(os.environ.get("NEXT"))  # parts that wait for approval
INTRO = ';try{if(!location.hash&&!sessionStorage.vitroSeen&&!matchMedia("(prefers-reduced-motion:reduce)").matches){sessionStorage.vitroSeen=1;document.documentElement.classList.add("intro")}}catch(e){}' if NEXT else ""


def head(t, lang, path, title, desc, up, lds, extra="", kind="website", intro=""):
    a = up + "assets/"
    alt = "".join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{T[l]["path"]}{path}">\n' for l in T)
    ld = "".join(f'<script type="application/ld+json">{j(x)}</script>\n' for x in lds)
    return f"""<!DOCTYPE html>
<html lang="{lang}" dir="{t["dir"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
<link rel="canonical" href="{SITE}{t["path"]}{path}">
{alt}<link rel="alternate" hreflang="x-default" href="{SITE}en/{path}">
{'<meta name="msvalidate.01" content="19433079981A908530FC8493A50B9484">' + chr(10) if not path else ""}<meta name="darkreader-lock">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0a1233">
<meta property="og:type" content="{kind}">
<meta property="og:site_name" content="Vitro">
<meta property="og:locale" content="{t["loc"]}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{SITE}{t["path"]}{path}">
<meta property="og:image" content="{SITE}assets/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{a}icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{a}icon.png">
<link rel="preload" href="{a}vazirmatn-extrabold.woff2" as="font" type="font/woff2" crossorigin>
{extra}<link rel="stylesheet" href="{a}{asset("style.css")}">
<script>document.documentElement.classList.add("js"){intro}</script>
{ld}</head>
<body>
{(HERE / "icons.svg").read_text()}"""


def top(lang, home, root, path="", at=None):
    """The menu: menu.js turns the logo into a projector. `at` is the lit section on pages that have no sections."""
    t = T[lang]
    m = "".join(f'<a href="{home}#{i}"{" class=on" if n == (at or 0) else ""}><span>{e(x)}</span></a>' for n, (i, x) in enumerate([("top", t["home"])] + list(t["menu"])))
    rows = "".join(f'<a href="{root}{x["path"]}{path}{IX}" lang="{l}" hreflang="{l}" dir="{x["dir"]}"{" aria-current=true" if l == lang else ""}><svg class="fl" aria-hidden="true"><use href="#f-{l}"/></svg><span>{x["name"]}</span></a>' for l, x in T.items())
    langs = f'<details class="lng"><summary aria-label="{e(t["lang"])}" title="{e(t["lang"])}">{GLOBE}</summary><div class="lm">{rows}</div></details>'
    return f"""<a class="skip" href="#download">{e(t["skip"])}</a>
<div id="scrim"></div><header id="nv"{"" if at is None else f' data-at="{at}"'}><canvas aria-hidden="true"></canvas><a class="pl" href="{home or "#top"}" aria-label="Vitro" data-play="{e(t["play_page"])}" data-stop="{e(t["stop_page"])}">{use("mark")}</a><b class="wm" aria-hidden="true">VITRO</b><nav class="v" aria-label="{e(t["secs"])}">{m}</nav>{langs}{f'<button id="tvb" aria-label="{e(t["back_tv"])}" tabindex="-1"></button>' if at is None else ""}</header>
"""


# a turning wire globe with a light in orbit: the arcs run from the right edge to the left, one after the other
GLOBE = '<svg class="glb" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="gb" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#8ff6ff"/><stop offset=".5" stop-color="#7fb0ff"/><stop offset="1" stop-color="#c79bff"/></linearGradient></defs><g fill="none" stroke="url(#gb)" stroke-linecap="round" transform="rotate(16 24 24)"><path d="M24 7A17 17 0 0 1 24 41A17 17 0 0 1 24 7" stroke-width="2.6"/><path d="M8.500 18Q24 23 39.500 18M8.500 30Q24 35 39.500 30" stroke-width="1.700" opacity=".8"/>' + "".join(f'<path class="mr" style="--i:{i}" d="M24 7A17 17 0 0 1 24 41" stroke-width="2"/>' for i in range(3)) + '</g><g class="orb"><circle cx="24" cy="2.800" r="2.600" fill="#fff"/></g></svg>'


def menu(a):
    return f'<script src="{a}{asset("menu.js")}" defer></script>\n<script src="{a}{asset("stats.js")}" defer></script>'


def foot(t, lang, home):
    g = "".join(f'<a href="{home}guide/{k}/{IX}">{e(x["h"])}</a>' for k, x in t["guides"].items())
    g += "".join(f'<a href="{home}{SLUG[k]}{IX}">{e(P[lang][k][0])}</a>' for k in SLUG)
    return f"""<footer class="w"><nav aria-label="{e(t["gh"])}">{g}</nav><p>{e(t["foot"])}</p><p>{e(t["only"])}</p><p>{e(t["made"])}</p></footer>"""


def dl(k):
    return DL + FILES[k]


ORG = {"@type": "Organization", "@id": SITE + "#org", "name": "Vitro", "url": SITE, "logo": SITE + "assets/icon.png", "sameAs": ["https://github.com/mrcaeed/vitro-updates"]}


def article(t, lang, path, h, s, kind="Article"):
    return {"@context": "https://schema.org", "@type": kind, "headline": h, "description": s, "inLanguage": lang, "image": SITE + "assets/og.jpg", "datePublished": "@@NEW@@", "dateModified": "@@MOD@@",
            "mainEntityOfPage": SITE + t["path"] + path, "about": {"@id": SITE + "#app"}, "author": ORG, "publisher": ORG}


def crumbs(t, path, h):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Vitro", "item": SITE + t["path"]}, {"@type": "ListItem", "position": 2, "name": h, "item": SITE + t["path"] + path}]}


def prose(sections):
    out = ""
    for h, items in sections:
        out += f"<h2>{e(h)}</h2>"
        for x in items:
            out += "<ol>" + "".join(f"<li>{e(i)}</li>" for i in x) + "</ol>" if isinstance(x, list) else f"<p>{e(x)}</p>"
    return out


def more(t, lang, home, key):
    """Links to the other guides and pages, and the day this one last changed."""
    p = P[lang]
    ls = [(f"guide/{k}/", g["h"]) for k, g in t["guides"].items() if k != key] + [(SLUG[k], p[k][0]) for k in SLUG if k != key]
    return f'<nav class="nxt" aria-label="{e(p["nxt"])}"><h2>{e(p["nxt"])}</h2><ul>' + "".join(f'<li><a href="{home}{u}{IX}">{e(h)}</a></li>' for u, h in ls) + f'</ul></nav><p class="upd">{e(p["upd"])} <time dir="ltr" datetime="@@MOD@@">@@MOD@@</time></p>'


def software(t, lang):
    return {"@context": "https://schema.org", "@type": "SoftwareApplication", "@id": SITE + "#app", "name": "Vitro",
            "alternateName": ["Vitro Player", "ویترو", "ویترو پلیر"], "url": SITE + t["path"], "description": t["desc"], "inLanguage": lang,
            "applicationCategory": "MultimediaApplication", "applicationSubCategory": "IPTV player", "operatingSystem": "Android 6.0+, Android TV, Google TV, Windows 64-bit",
            "softwareVersion": VERSION, "image": SITE + "assets/og.jpg", "downloadUrl": [dl("phone"), dl("win")], "isAccessibleForFree": True,
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}, "featureList": [f[0] for f in t["feats"].values()],
            "sameAs": ["https://github.com/mrcaeed/vitro-updates"], "releaseNotes": "https://github.com/mrcaeed/vitro-updates/releases/latest",
            "publisher": ORG}


def install(t):
    G = t["get"]
    ic = lambda d: f'<i class="ix" data-i="{d}" aria-hidden="true"></i>'
    num = lambda i: fa(t, str(i + 1))
    sat = "".join(f'<button class="sat{" on" if d == "tv" else ""}" data-d="{d}">{ic(d)}<b>{e(x["h"])}</b></button>' for d, x in G.items())
    orb = "".join(f'<a class="ob{" on" if d == "tv" else ""}" data-d="{d}" data-get="{d}" href="{dl(d)}">{ic(d)}<b>{e(x["b"])}</b>{use("down")}</a>' for d, x in G.items())
    stp = "".join(f'<div class="sp{" on" if d == "tv" else ""}" data-d="{d}"><h3>{e(x["h"])}</h3><p>{e(x["p"])}</p><ol>{"".join(f"<li><b>{num(i)}</b><span>{e(s)}</span></li>" for i, s in enumerate(x["s"]))}</ol></div>' for d, x in G.items())
    return f'<div class="inst i4"><div class="uni"><i class="ring r-a"></i><i class="ring r-b"></i><svg class="pr" viewBox="0 0 200 200"><defs><linearGradient id="pg"><stop stop-color="#4fe3ff"/><stop offset="1" stop-color="#b07bff"/></linearGradient></defs><circle cx="100" cy="100" r="95"/><circle class="go2" cx="100" cy="100" r="95"/></svg><div class="iorb"><i class="lq"><u></u><u></u></i>{orb}<i class="gl"></i></div>{sat}</div><div class="sps">{stp}</div></div>'


# when each step of the tutorial videos starts, and the length
STEPS = {"android-tv": [0, 6, 12, 18, 25, 30, 38], "xtream-m3u": [0, 6.5, 12, 17, 22, 29, 35, 42], "buffering": [0, 5.5, 11, 16, 22, 26.5, 31.5, 36.5, 44.5]}


def captions(t, key):
    """What the video shows, step by step, in the words of the guide itself."""
    b = [x[1] for x in t["guides"][key]["body"]]
    cut = lambda s: re.split(r"(?<=[.؟?!])\s+", s)
    if key == "android-tv":
        wifi, *rest = cut(b[2][0])
        out = [*b[0][0], wifi, " ".join(rest)]
    elif key == "xtream-m3u":
        out = ["Xtream: " + cut(b[0][0])[0], "M3U: " + cut(b[1][0])[0], *b[2][0], cut(b[3][0])[0]]
    else:
        out = [*b[0][0], *b[1][0], cut(b[2][0])[0]]
    assert len(out) == len(STEPS[key]) - 1 and all(out), (t["path"], key)
    return out


def vtt(t, key):
    at = lambda x: f"00:{int(x // 60):02d}:{x % 60:06.3f}"
    S = STEPS[key]
    return "WEBVTT\n\n" + "\n".join(f"{at(a)} --> {at(b)}\n{c}\n" for a, b, c in zip(S, S[1:], captions(t, key)))


def tutorial(t, lang, key, a, later=False):
    S = STEPS[key]; n = S[-1]
    seg = "".join(f'<i style="flex:{y - x:g}"><u></u></i>' for x, y in zip(S, S[1:]))
    cap = "".join(f'<p{" class=on" if not i else ""}><small>{fa(t, str(i + 1))}</small><span>{e(c)}</span></p>' for i, c in enumerate(captions(t, key)))
    tr = f'<track kind="captions" srclang="{lang}" label="{e(t["name"] if "name" in t else lang)}" src="{a}vid/{key}.{lang}.vtt">' if OUT == DOCS else ""
    return f'''<figure class="vtu" data-s="{" ".join(f"{x:g}" for x in S)}"><div class="ttv"><video playsinline muted preload="none" width="1280" height="720" {"data-" if later else ""}poster="{a}vid/{key}.jpg" src="{a}vid/{key}.mp4">{tr}</video><button class="ttp" aria-label="{e(t["gb"][1])}">{use("play")}</button></div><div class="ttc" aria-live="polite">{cap}</div><div class="ttb"><button class="ttk" aria-label="{e(t["gb"][1])}">{use("play")}{use("pause")}</button><div class="tts" role="slider" tabindex="0" aria-label="{e(t["gb"][1])}" aria-valuemin="0" aria-valuemax="{n:g}" aria-valuenow="0">{seg}</div><time>0:00 / {int(n // 60)}:{int(n % 60):02d}</time><button class="ttf" aria-label="Fullscreen">{use("fs")}</button></div></figure>'''


def stories(t, a, lang):
    """The guides as story cards: one page per section, showing its heading and first lines."""
    first = lambda b: b[0][0] if isinstance(b[0], list) else b[0]
    cards = ""
    for (g, x), pic in zip(t["guides"].items(), ("tv", "list", "net")):
        pages = "".join(f'<div class="q4p"><h4><small>{fa(t, str(i + 1))}</small>{e(h)}</h4><p>{e(first(b))}</p></div>' for i, (h, b) in enumerate(x["body"]))
        cards += f'''<div class="q4c k-{pic}" data-g="{g}"><div class="q4n"><i class="q4a"></i><i class="q4a b"></i><i class="q4r"></i><div class="q4o"><img src="{a}{asset("st-" + pic + ".webp")}" alt="" loading="lazy" width="230"></div><i class="q4w"></i><div class="q4b">{"<i><u></u></i>" * len(x["body"])}</div><div class="q4h"><span>{use(x["i"])}</span><b>{e(x["h"])}</b></div><strong class="q4k">{e(x["h"])}</strong>{pages}<a class="go qgo" data-tut="{g}" href="guide/{g}/{IX}">{use("play")}<span>{e(t["gb"][1])}</span></a><a class="qgl" href="guide/{g}/{IX}">{e(t["gb"][0])}</a></div></div>'''
    dl = "".join(f'<dialog class="ttd" id="tut-{g}" aria-label="{e(x["h"])}"><button class="ttx" aria-label="×">{use("x")}</button><h3>{e(x["h"])}</h3>{tutorial(t, lang, g, a, True)}</dialog>' for g, x in t["guides"].items())
    return f'<div class="qg q4">{cards}</div>{dl}'


def words(s):
    """Words that appear one by one; neighbouring Latin words stay together so right-to-left text keeps their order."""
    return re.findall(r"[A-Za-z0-9]+(?: [A-Za-z0-9]+)+\S*|\S+", s) if re.search("[\u0600-\u06ff]", s) else s.split()


def assistant(t):
    """The questions as a voice assistant: tap a question, the answer appears word by word."""
    q = "".join(f'<button class="w1q">{e(x)}</button>' for x, _ in t["faq"])
    an = "".join(f'<div class="w1a"><h3>{e(x)}</h3><p>{" ".join(f"<span>{e(w)}</span>" for w in words(y))}</p></div>' for x, y in t["faq"])
    return f'<div class="wq w1"><div class="w1c"><button class="w1m" aria-label="{e(t["sec"]["q"])}"><i></i><i></i><i></i><b>{use("mic")}</b></button><span class="w1v" aria-hidden="true">{"<u></u>" * 41}</span><div class="w1s">{an}</div></div><div class="w1l">{q}</div></div>'


def page(lang):
    t = T[lang]
    up = t["up"]; a = up + "assets/"; F = t["feats"]
    st = dict(t["js"], a=a, ch=[dict(c, f=f) for c, f in zip(t["ch"], CLIPS)])
    lds = [software(t, lang), {"@context": "https://schema.org", "@type": "WebSite", "name": "Vitro", "url": SITE, "inLanguage": list(T)},
           {"@context": "https://schema.org", "@type": "FAQPage", "inLanguage": lang, "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": x}} for q, x in t["faq"]]}]
    k = t["js"]["k"]
    btn = lambda act, ic, lab, c="", pid="", p=False: f'<button class="b {c}"{pid} data-act="{act}" aria-label="{e(lab)}" title="{e(lab)}"{" aria-pressed=false" if p else ""}>{use(ic)}</button>'
    ths = "".join(f'<button class="th" data-i="{i}" aria-label="{e(c["n"])}"><img src="{a}tv/{f}-s.jpg" alt="" width="320" height="180"></button>' for i, (c, f) in enumerate(zip(t["ch"], CLIPS)))
    dls = "".join(f'<a class="d g" data-dev="{d}" href="{dl(d)}"><i class="rim"></i><i class="ln"></i><span class="ic"><span class="dv" style="background-image:url({a}{asset("ic-" + d + ".webp")})"></span></span><span><strong>{e(x[0])}</strong><small>{e(x[1])}</small></span>{use("down")}</a>' for d, x in t["dls"].items())
    pic = lambda n: f'<img src="{a}tv/{n}-s.jpg" alt="" width="320" height="180" loading="lazy">'
    net = f'<div class="net"><canvas id="px" width="480" height="270" role="img" aria-label="{e(F["net"][0])}"></canvas><div><b id="spq">Full HD</b><span id="spm"></span><label for="spd"><span>{e(t["slow"])}</span><span>{e(t["fast"])}</span></label><input type="range" id="spd" min="0" max="100" value="80" aria-label="{e(t["spd"])}"></div></div>'
    voice = f'<div class="ask"><div class="orb" aria-hidden="true"><i></i><i></i><i></i>{use("mic")}</div><div class="mic"><span id="say">{e(t["js"]["say"][0][0])}</span><span class="wv" aria-hidden="true">{"".join(f"<i style=--i:{i}></i>" for i in range(6))}</span></div><div id="sayr">{e(t["js"]["say"][0][1])}</div><div class="hits" aria-hidden="true">{pic("night")}{pic("dusk")}{pic("day")}</div></div>'
    code = '<div class="pair" aria-hidden="true"><div class="ptv"><small>Vitro</small><div id="code">' + "".join(f"<b>{fa(t, n)}</b>" for n in "482917") + '</div></div><i class="ray"></i><div class="pph"><div id="pin">' + "<b></b>" * 6 + '</div><div class="keys">' + "".join(f"<i>{fa(t, n)}</i>" for n in range(1, 10)) + "</div></div></div>"
    dev = f'<div class="dev" aria-hidden="true"><div>{pic("desert")}<i></i></div><div>{pic("desert")}<i></i></div><div>{pic("desert")}<i></i></div></div>'
    tools = f'<div class="mini"><div class="mv">{pic("space")}<span class="t0">{e(t["ch"][3]["cc"][1])}</span><span class="t1"><b>فارسی</b><b>English</b><b>العربية</b></span><span class="t2">1.5×</span><span class="t3">{fa(t, "30:00")}</span><span class="t4">{use("next")}{fa(t, 5)}</span><span class="t5">{pic("night")}</span><span class="t6"><b>Full HD</b><b>HD</b><b>480p</b></span><i></i></div><div class="tools">' + "".join(f'<button class="tool">{e(x)}</button>' for x in t["chips"]) + "</div></div>"
    hm = '<div class="hm">' + "".join(f"<figure>{pic(n)}<figcaption>{e(x)}</figcaption></figure>" for n, x in zip(["desert", "dusk", "space", "day"], t["hm"])) + "</div>"
    LG = [("fa", "فارسی", "پخش زنده"), ("en", "English", "Live TV"), ("ar", "العربية", "بث مباشر"), ("tr", "Türkçe", "Canlı TV"), ("ru", "Русский", "Прямой эфир"), ("es", "Español", "TV en directo"), ("fr", "Français", "En direct"), ("de", "Deutsch", "Live-TV")]
    langs8 = '<div class="spk"><strong id="word" aria-hidden="true">' + LG[0][2] + '</strong><div class="lgs">' + "".join(f'<button lang="{c}" data-w="{w}">{n}</button>' for c, n, w in LG) + "</div></div>"
    SC = [("net", net, "night"), ("voice", voice, "dusk"), ("code", code, "day"), ("sync", dev, "desert"), ("player", tools, "space"), ("home", hm, "dusk"), ("lang", langs8, "space")]
    scenes = "".join(f'<article class="sc" data-s="{k0}" ><i class="bg" style="background-image:url({a}tv/{b}-s.jpg)"></i><div class="tt"><h3>{e(F[k0][0])}</h3><p>{e(F[k0][1])}</p></div><div class="demo">{d}</div></article>' for i, (k0, d, b) in enumerate(SC))
    ICO = dict(net="wave", voice="mic", code="list", sync="sync", player="cc", home="home", lang="globe"); keys = [x[0] for x in SC]
    SH = dict(zip(keys, t["keys"], strict=True)); T1 = t["sec"]; R = t["remote"]
    play = f'<button class="ok" data-go="play" aria-pressed="false" aria-label="{e(R[1])}"><span class="z">{use("pause")}</span><span class="y">{use("play")}</span></button>'
    fb = lambda x, c="": f'<button class="fb {c}" data-k="{x}" aria-label="{e(F[x][0])}"><i>{use(ICO[x])}</i><span dir="auto">{e(SH[x])}</span></button>'
    feat = f'''<div class="tvw"><div class="halo"></div><div class="screen">{scenes}<div class="zap"></div></div><div class="foot2"></div></div><div class="ir"></div><div class="rc" dir="ltr"><div class="rb"><div class="r1"><button class="pw" data-go="power" aria-label="{e(R[3])}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v8M6.500 6.500a8 8 0 1 0 11 0" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></svg></button><em></em>{fb("voice", "mc")}</div><div class="pad"><button data-go="prev" aria-label="{e(R[0])}"></button><button data-go="next" aria-label="{e(R[2])}"></button><button data-go="prev" aria-label="{e(R[0])}"></button><button data-go="next" aria-label="{e(R[2])}"></button>{play}</div><div class="r3">{"".join(fb(x) for x in keys if x != "voice")}</div><b>VITRO</b></div></div>'''
    nh, np, nb = t["naviru"]
    pre = f'<link rel="preload" href="{a}tv/night.jpg" as="image" fetchpriority="high">\n'
    return head(t, lang, "", t["title"], t["desc"], up, lds, pre, intro=INTRO) + f"""<div id="bg" aria-hidden="true"></div>
{top(lang, "", up)}<main>
<div class="hero w"><div id="stage"><div id="tv" class="load boot" data-q="0"><canvas id="amb" width="16" height="9" aria-hidden="true"></canvas><div class="ply bk b"></div><div class="ply bk a"></div>{"".join(f'<div class="ply edge" style="--i:{i}"></div>' for i in range(8, 0, -1))}
<div class="fr"><div id="chs" role="group" aria-label="{e(k["chs"])}">{ths}</div><div id="scr"><video id="vid" muted loop playsinline autoplay preload="auto" poster="{a}tv/night.jpg" aria-label="{e(t["ch"][0]["n"])}"></video><div class="inf"><div><strong id="cn">{e(t["ch"][0]["n"])}</strong><small id="cd">{e(t["ch"][0]["d"])}</small></div><span class="tag lv">{e(t["live"])}</span><span class="tag" id="q">240p</span></div><div id="cct"></div><div id="toast" role="status"></div><div class="ldr"><div id="ring"><span id="pc"></span></div><span id="ld"></span></div><div class="bigp g">{use("play")}</div></div></div>
<div class="pip"><video id="pvid" muted loop playsinline preload="none" aria-hidden="true"></video><button class="sw" data-act="swap" aria-label="{e(k["swap"])}" title="{e(k["swap"])}"><span id="pn"></span></button><button class="x" data-act="pip" aria-label="{e(k["pipx"])}">{use("x")}</button></div>
<div class="bar"><button class="b" id="play" data-act="play" aria-label="{e(k["pause"])}"><span class="z">{use("pause")}</span><span class="y">{use("play")}</span></button>{btn("prev", "prev", k["prev"], "o")}{btn("next", "next", k["next"])}<span id="tm"></span><input type="range" id="seek" min="0" max="1000" value="0" aria-label="{e(k["seek"])}">{btn("snd", "snd", k["snd"], p=True)}{btn("weak", "wave", k["weak"], p=True)}{btn("cc", "cc", k["cc"], "o", p=True)}{btn("pip", "pip", k["pip"], "o", ' id="bpip"', True)}{btn("fs", "fs", k["fs"])}</div></div></div>
<div class="say"><h1><b class="lh">{e(t["h1"])}</b><span>{e(t["h1s"])}</span></h1><div class="pill g"><span>Xtream</span><i>/</i><span>M3U</span></div><div class="dls">{dls}</div></div></div>
<section id="features" class="fv"><div class="w"><h2>{e(T1["f"][0])}</h2><p class="sub">{e(T1["f"][1])}</p></div><div class="stg">{feat}</div></section>
<section class="w" id="download"><h2>{e(T1["d"][0])}</h2><p class="sub">{e(T1["d"][1])}</p>{install(t)}<p class="ver">{e(t["ver"])} <span data-version>{fa(t, VERSION)}</span></p></section>
<section class="w" id="guide"><h2>{e(t["gh"])}</h2>{stories(t, a, lang)}</section>
<section class="w faq" id="faq"><h2>{e(T1["q"])}</h2>{assistant(t)}</section>
<div class="w"><aside class="nv g"><div><h3>{e(nh)}</h3><p>{e(np)}</p></div><a href="{NAVIRU}" rel="noopener">{e(nb)}</a></aside></div>
</main>
{foot(t, lang, "")}
<script type="application/json" id="strings">{j(st)}</script>
<script src="{a}{asset("app.js")}" defer></script>
<script src="{a}{asset("remote.js")}" defer></script>
<script src="{a}{asset("scenes.js")}" defer></script><script src="{a}{asset("orb.js")}" defer></script><script src="{a}{asset("stories.js")}" defer></script><script src="{a}{asset("voice.js")}" defer></script><script src="{a}{asset("tutorial.js")}" defer></script>{f'<script src="{a}{asset("intro.js")}" defer></script>' if NEXT else ""}
{menu(a)}
</body>
</html>
"""


def guide(lang, key):
    t = T[lang]; g = t["guides"][key]; path = f"guide/{key}/"; home = "../../"; up = home + t["up"]
    body = prose(g["body"])
    lds = [article(t, lang, path, g["h"], g["s"]),
           {"@context": "https://schema.org", "@type": "VideoObject", "name": g["h"], "description": g["s"], "inLanguage": lang, "thumbnailUrl": f"{SITE}assets/vid/{key}.jpg", "contentUrl": f"{SITE}assets/vid/{key}.mp4", "uploadDate": "2026-12-30T00:00:00+00:00", "duration": f"PT{round(STEPS[key][-1])}S"},
           crumbs(t, path, g["h"])]
    foots = foot(t, lang, home)
    return head(t, lang, path, g["h"] + " | Vitro", g["s"], up, lds, kind="article") + f"""<div id="bg" aria-hidden="true"></div>
{top(lang, home + IX, up, path, 3)}<main class="w"><article class="art g"><p class="crumb"><a href="{home}{IX}">Vitro</a> / {e(t["gh"])}</p><h1>{e(g["h"])}</h1><p>{e(g["lead"])}</p>{tutorial(t, lang, key, up + "assets/")}{body}<a class="go" href="{home}{IX}#download">{use("down")}{e(t["dlk"])}</a>{more(t, lang, home, key)}</article></main>
{foots}
<script src="{up}assets/{asset("tutorial.js")}" defer></script>
{menu(up + "assets/")}
</body>
</html>
"""


def plain(lang, key):
    """The pages of pages.py: a table when there is one, then short sections."""
    t = T[lang]; h, s, lead, table, sections = P[lang][key]; path = SLUG[key]; home = "../" * path.count("/"); up = home + t["up"]
    tab = ""
    if key == "about":
        tab = '<table class="facts"><tbody>' + "".join(f'<tr><th scope="row">{e(a)}</th><td>{e(b.replace("{v}", fa(t, VERSION)))}</td></tr>' for a, b in table) + "</tbody></table>"
    elif table:
        hd, *rows = table
        tab = '<table class="cmp"><thead><tr>' + "".join(f'<th scope="col">{e(x)}</th>' for x in hd) + "</tr></thead><tbody>" + "".join(f'<tr><th scope="row">{e(x[0])}</th>' + "".join(f'<td data-h="{e(l)}">{e(c)}</td>' for l, c in zip(hd[1:], x[1:])) + "</tr>" for x in rows) + "</tbody></table>"
    src = f'<p class="upd">{e(P[lang]["off"])}: ' + ", ".join(f'<a href="{u}" rel="noopener">{n}</a>' for n, u in LINKS) + "</p>" if key == "compare" else ""
    lds = [article(t, lang, path, h, s, "AboutPage" if key == "about" else "Article"), software(t, lang), crumbs(t, path, h)]
    return head(t, lang, path, h + " " + t["title"].split(" | ")[1] if key == "about" else h if "Vitro" in h else h + " | Vitro", s, up, lds, kind="article") + f"""<div id="bg" aria-hidden="true"></div>
{top(lang, home + IX, up, path, 3)}<main class="w"><article class="art g"><p class="crumb"><a href="{home}{IX}">Vitro</a> / {e(t["gh"])}</p><h1>{e(h)}</h1><p>{e(lead)}</p>{tab}{prose(sections)}{src}<a class="go" href="{home}{IX}#download">{use("down")}{e(t["dlk"])}</a>{more(t, lang, home, key)}</article></main>
{foot(t, lang, home)}
{menu(up + "assets/")}
</body>
</html>
"""


def dated(url, text):
    """Fills in when a page first appeared and last changed. Only its words count, not a new style or version number."""
    seen = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", re.sub(r"<(script|style|svg|footer|header|nav)\b.*?</\1>", " ", text, flags=re.S))).replace(fa(T["fa"], VERSION), "").replace(VERSION, "")
    k = hashlib.sha1(seen.encode()).hexdigest()[:12]; old = DATES.get(url)
    today = datetime.datetime.now(datetime.timezone.utc).date().isoformat()
    if not old or old[0] != k:
        DATES[url] = [k, old[1] if old else today, today]
    return text.replace("@@NEW@@", DATES[url][1]).replace("@@MOD@@", DATES[url][2])


DATES_FILE = HERE / "dates.json"
DATES = json.loads(DATES_FILE.read_text()) if DATES_FILE.exists() else {}


ICON = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#3fe0c5"/><stop offset="1" stop-color="#5aa9ff"/></linearGradient></defs><rect width="120" height="120" rx="28" fill="#0a1d27"/><g transform="translate(13 12) scale(.8)"><rect x="10" y="20" width="72" height="72" rx="22" fill="url(#g)"/><rect x="36" y="28" width="72" height="72" rx="22" fill="#fff" fill-opacity=".22" stroke="#fff" stroke-opacity=".7" stroke-width="3"/><path d="M63 50 85 64 63 78Z" fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round"/></g></svg>'''


def llms():
    f, n = T["en"], T["fa"]
    out = f"# Vitro\n\n> {f['desc']}\n\nVitro (ویترو) is a free IPTV player app for Android 6+, Android TV / Google TV and 64-bit Windows. It contains no channels, films or subscriptions: people add the Xtream or M3U list they already have. There is no iPhone, Samsung or LG version yet. Current version: {VERSION}.\n\n## Features\n"
    out += "".join(f"- {h}: {p}\n" for h, p in f["feats"].values())
    out += "\n## Pages\n" + "".join(f"- [{T[l]['title']}]({SITE}{T[l]['path']})\n" + "".join(f"- [{g['h']}]({SITE}{T[l]['path']}guide/{k}/): {g['s']}\n" for k, g in T[l]["guides"].items()) + "".join(f"- [{P[l][k][0]}]({SITE}{T[l]['path']}{SLUG[k]}): {P[l][k][1]}\n" for k in SLUG) for l in T)
    out += f"\n## Downloads\n- Android and Android TV (APK): {dl('phone')}\n- Windows installer: {dl('win')}\n\n## Questions\n" + "".join(f"### {q}\n{x}\n\n" for q, x in f["faq"])
    return out + f"## فارسی\n{n['desc']}\n"


if __name__ == "__main__":
    if OUT != DOCS:
        shutil.copytree(DOCS / "assets", OUT / "assets", dirs_exist_ok=True)
    (OUT / "assets/vid").mkdir(parents=True, exist_ok=True)
    urls = []
    for lang, t in T.items():
        for path, text in [("", page(lang))] + [(f"guide/{k}/", guide(lang, k)) for k in t["guides"]] + [(SLUG[k], plain(lang, k)) for k in SLUG]:
            p = OUT / t["path"] / path
            p.mkdir(parents=True, exist_ok=True)
            (p / "index.html").write_text(dated(SITE + t["path"] + path, text))
            urls.append((path, SITE + t["path"] + path))
        for k in STEPS:
            (OUT / f"assets/vid/{k}.{lang}.vtt").write_text(vtt(t, k))
    (OUT / "assets/icon.svg").write_text(ICON)
    for f in ("style.css", "app.js", "remote.js", "scenes.js", "orb.js", "stories.js", "voice.js", "tutorial.js", "menu.js", "stats.js", "intro.js", "ic-tv.webp", "ic-phone.webp", "ic-win.webp", "st-tv.webp", "st-list.webp", "st-net.webp"):
        shutil.copy(HERE / f, OUT / "assets" / f)
    (OUT / "assets/style.css").write_text(armour((HERE / "style.css").read_text()))
    if OUT == DOCS:
        DATES_FILE.write_text(json.dumps(DATES, indent=0) + "\n")
        (OUT / ".nojekyll").touch()
        (OUT / "fc5186c72f91a099dada7b737c2f0cb3.txt").write_text("fc5186c72f91a099dada7b737c2f0cb3")  # IndexNow: lets Bing accept page updates without an account
        (OUT / "CNAME").write_text(SITE.split("/")[2] + "\n")
        bots = "".join(f"User-agent: {b}\nAllow: /\n\n" for b in ["*", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Perplexity-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "Google-Extended", "Bingbot"])
        (OUT / "robots.txt").write_text(bots + f"Sitemap: {SITE}sitemap.xml\n")
        (OUT / "llms.txt").write_text(llms())
        alts = lambda p: "".join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{SITE}{T[l]["path"]}{p}"/>' for l in T)
        (OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'
            + "".join(f"<url><loc>{u}</loc><lastmod>{DATES[u][2]}</lastmod>{alts(p)}</url>\n" for p, u in urls) + "</urlset>\n")
