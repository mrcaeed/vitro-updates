#!/usr/bin/env python3
"""Builds the Vitro website into docs/ (Persian at /, English at /en/).

Edit the texts below, style.css or tv.js, then run:  python3 site/build.py
Pictures and fonts live in docs/assets/.
"""
import html, json, pathlib, shutil

SITE = "https://vitroplayer.com/"
VERSION = "7.6"  # shown until the page has read the newest one from update.json
DL = "https://github.com/mrcaeed/vitro-updates/releases/latest/download/"
NAVIRU = "https://godl.asia/vitro?ref=vitro_landing"

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / "docs"

T = {
"fa": dict(
    dir="rtl", path="", up="", other=("English", "en/", "en"), vnum="۷.۶",
    title="Vitro | پلیر IPTV برای اندروید، تلویزیون و ویندوز",
    desc="Vitro پلیر شیشه‌ای و روان برای لیست‌های Xtream و M3U خودت است: پخش زنده، فیلم و سریال، جست‌وجو با صدا و پخش پایدار با اینترنت ضعیف، روی گوشی، اندروید تی‌وی و ویندوز.",
    skip="رفتن به متن", manual="دفترچهٔ راهنما", kc="کانال", kv="صدا", remote="ریموت",
    h1="Vitro، پلیر IPTV برای گوشی، تلویزیون و ویندوز",
    lead="لیست Xtream یا M3U خودت را وارد کن و کانال‌های زنده، فیلم‌ها و سریال‌هایت را با یک پلیر روان ببین. هر فیلم و قسمت از همان‌جا که مانده بودی ادامه پیدا می‌کند.",
    steps=[("نصبش کن", "فایل دستگاهت را از بخش دانلود بگیر."), ("لیستت را وارد کن", "مشخصات Xtream یا لینک M3U سرویس خودت."), ("تماشا کن", "دفعهٔ بعد، ادامهٔ تماشا در صفحهٔ اول است.")],
    dh="Vitro را نصب کن", ver="نسخهٔ",
    cards=[("اندروید و اندروید تی‌وی", "یک فایل برای گوشی، تبلت، تلویزیون و باکس اندرویدی. اندروید ۶ به بالا.", "اگر اندروید اجازهٔ نصب خواست، آن را فقط برای همان مرورگر روشن کن. روی تلویزیون، فایل را با مرورگر تلویزیون یا فلش نصب کن.", "دانلود برای اندروید"),
           ("ویندوز", "نصب‌کنندهٔ کامل برای ویندوز ۶۴ بیتی. برنامهٔ دیگری لازم نیست.", "نصب‌کننده هنوز امضای دیجیتال ندارد و ممکن است ویندوز هشدار «ناشر ناشناس» بدهد. فقط از همین صفحه دانلودش کن.", "دانلود برای ویندوز")],
    naviru=("اتصال امن موقع تماشا", "Naviru اتصالت را رمزنگاری می‌کند و روی وای‌فای عمومی یا اینترنت ناپایدار به کار می‌آید. تست رایگان دارد و کد VITRO پنج درصد تخفیف می‌دهد.", "امتحان رایگان Naviru"),
    foot="Vitro یک پلیر رسانه است و هیچ محتوایی ارائه، میزبانی یا فروش نمی‌دهد. مسئولیت قانونی بودن لیست‌های پخش با کاربر است.",
    made="ساخته‌شده توسط تیم Naviru",
    tv=dict(
        ch=["خانه", "زنده", "سریال و فیلم", "امکانات", "دانلود", "سؤال‌ها"], off="خاموش است. دکمهٔ روشن را بزن.", offs="خاموش",
        home=["این سایت یک تلویزیون است", "کانال را عوض کن و ببین Vitro چطور لیست Xtream یا M3U خودت را روی گوشی، تلویزیون و ویندوز پخش می‌کند."],
        get="دانلود", watch="پخش زنده", play="پخش", back="برگشت", next="بعدی", upnext="بعدی", onair="زنده", weaken="اینترنت را ضعیف کن",
        live=[["فوتبال، شب فینال", "قرمز", "۲ - ۱", "آبی", "والیبال"], ["والیبال، ست پنجم", "سبز", "۱۴ - ۱۳", "سفید", "فوتبال"]],
        weak=["اینترنت که ضعیف شود، کیفیت پایین می‌آید ولی پخش نمی‌ایستد.", "سرعت اینترنت افتاد…", "کیفیت پایین آمد، پخش ادامه دارد.", "هنوز قطع نشده!", "اینترنت برگشت، کیفیت بالا می‌رود.", "دوباره Full HD، بدون قطع شدن پخش."],
        shows=[None, None, ["خط بیابان", "سریال · فصل ۵ · قسمت ۱۴"], ["جادهٔ خاموش", "سریال · فصل ۱ · قسمت ۱"], ["پادشاهی آتش", "سریال · فصل ۷ · قسمت ۴"], ["مدار نهم", "فیلم · ۲ ساعت و ۱۹ دقیقه"]],
        load=[["وصل شدن", "دریافت تصویر"], ["وصل شدن به کانال", "بافر تصویر زنده"], ["آماده کردن بعدی", "پخش"], ["روشن شدن Vitro", "خواندن لیست کانال‌ها", "آماده"]],
        feath="چه کارهایی می‌کند", geth="Vitro را نصب کن", faqh="سؤال‌ها", only="Vitro فقط پلیر است و محتوایی ارائه نمی‌دهد. نام‌ها و صحنه‌ها نمونه است.",
        dl=[["اندروید و تلویزیون", "گوشی، تبلت، Android TV و Google TV"], ["ویندوز", "نصب‌کنندهٔ کامل، ۶۴ بیتی"]],
        keys=dict(up="بالا", down="پایین", left="چپ", right="راست", power="روشن و خاموش", ok="تأیید", next="بعدی", play="پخش و توقف", home="خانه")),
    feats=[("search", "جست‌وجو با صدا", "بگو یا بنویس، پیدا می‌شود", "جست‌وجوی هم‌زمان بین کانال‌ها، فیلم‌ها و سریال‌ها؛ با صدا هم کار می‌کند و غلط‌های کوچک را می‌فهمد."),
           ("wave", "اینترنت ضعیف", "اینترنت ضعیف، پخش پایدار", "کیفیت با سرعت اینترنت تنظیم می‌شود و بعد از قطعی، خودش دوباره وصل می‌شود."),
           ("sync", "همگام‌سازی", "همهٔ دستگاه‌ها هماهنگ", "علاقه‌مندی‌ها و ادامهٔ تماشا بین گوشی، تلویزیون و کامپیوترت یکی می‌ماند."),
           ("play", "پلیر کامل", "پلیری که همه‌چیز دارد", "زیرنویس، زبان صدا، سرعت پخش، تایمر خواب، قسمت بعد خودکار و تصویر در تصویر."),
           ("home", "خانهٔ هوشمند", "خانه‌ای که تو را می‌شناسد", "ادامهٔ تماشا، تازه‌ترین‌ها، بازی‌های امروز و یک پیشنهاد برای امشب، همه در صفحهٔ اول."),
           ("live", "انتقال با کد", "با ۶ رقم روی تلویزیون", "اکانت را روی گوشی وارد کن و کد تلویزیون را بزن. تایپ با ریموت لازم نیست.")],
    faq=[("Vitro کانال یا فیلم هم دارد؟", "نه. Vitro فقط پلیر است. لیست سرویسی را که خودت داری وارد می‌کنی."),
         ("با چه سرویس‌هایی کار می‌کند؟", "با هر سرویسی که مشخصات Xtream Codes یا لینک M3U بدهد."),
         ("روی تلویزیون من نصب می‌شود؟", "اگر Android TV یا Google TV دارد، بله. نسخهٔ سامسونگ و ال‌جی فعلاً نداریم."),
         ("مشخصات اکانتم کجا می‌ماند؟", "روی دستگاه خودت. رمزت برای همگام‌سازی فرستاده نمی‌شود."),
         ("برای آیفون هم هست؟", "فعلاً نه. Vitro الان برای اندروید، اندروید تی‌وی و ویندوز است."),
         ("به چه زبان‌هایی است؟", "فارسی، انگلیسی، عربی، ترکی، روسی، اسپانیایی، فرانسوی و آلمانی."),
         ("چطور آپدیت می‌شود؟", "وقتی نسخهٔ تازه بیاید، خود اپ خبر می‌دهد. اکانت‌ها و علاقه‌مندی‌ها سر جایشان می‌مانند.")]),
"en": dict(
    dir="ltr", path="en/", up="../", other=("فارسی", "../", "fa"), vnum=VERSION,
    title="Vitro | IPTV player for Android, Android TV and Windows",
    desc="Vitro is a smooth, glassy player for your own Xtream and M3U lists: live channels, movies and series, voice search and steady playback on weak internet, on phones, Android TV and Windows.",
    skip="Skip to content", manual="User manual", kc="Channel", kv="Volume", remote="Remote",
    h1="Vitro, the IPTV player for phones, TVs and Windows",
    lead="Add your own Xtream or M3U list and watch your live channels, movies and series in one smooth player. Every film and episode picks up where you stopped.",
    steps=[("Install it", "Get the file for your device from Download."), ("Add your list", "Your service’s Xtream details or M3U link."), ("Watch", "Next time, the first screen shows what to continue.")],
    dh="Install Vitro", ver="Version",
    cards=[("Android and Android TV", "One file for phones, tablets, TVs and Android boxes. Android 6 or newer.", "If Android asks for permission to install, allow it for that browser only. On a TV, install the file from the TV’s browser or a USB stick.", "Download for Android"),
           ("Windows", "A complete installer for 64-bit Windows. You need nothing else.", "The installer is not digitally signed yet, so Windows may warn about an unknown publisher. Download it only from this page.", "Download for Windows")],
    naviru=("A private connection while you watch", "Naviru encrypts your connection, which helps on public Wi-Fi or an unstable line. There is a free trial, and the code VITRO takes 5% off.", "Try Naviru free"),
    foot="Vitro is a media player. It does not provide, host or sell any content. Users are responsible for the legality of the playlists they add.",
    made="Made by the Naviru team",
    tv=dict(
        ch=["Home", "Live", "Series and movies", "Features", "Download", "Questions"], off="It’s off. Press the power button.", offs="Off",
        home=["This site is a television", "Change the channel to see how Vitro plays your own Xtream or M3U list on phones, TVs and Windows."],
        get="Download", watch="Watch live", play="Play", back="Back", next="Next", upnext="Up next", onair="Live", weaken="Slow internet",
        live=[["Football, the final", "Red", "2 - 1", "Blue", "Volleyball"], ["Volleyball, fifth set", "Green", "14 - 13", "White", "Football"]],
        weak=["When the internet gets weak, quality drops but playback doesn’t stop.", "The internet slowed down…", "Lower quality, still playing.", "It still hasn’t stopped!", "The internet is back, quality is rising.", "Full HD again, without a break."],
        shows=[None, None, ["Desert Line", "Series · Season 5 · Episode 14"], ["The Quiet Road", "Series · Season 1 · Episode 1"], ["Kingdom of Fire", "Series · Season 7 · Episode 4"], ["Ninth Orbit", "Movie · 2 h 19 min"]],
        load=[["Connecting", "Receiving the picture"], ["Connecting to the channel", "Buffering live picture"], ["Getting the next one ready", "Playing"], ["Starting Vitro", "Reading the channel list", "Ready"]],
        feath="What it does", geth="Install Vitro", faqh="Questions", only="Vitro is only a player and provides no content. Names and scenes are samples.",
        dl=[["Android and TV", "Phone, tablet, Android TV and Google TV"], ["Windows", "Complete installer, 64-bit"]],
        keys=dict(up="Up", down="Down", left="Left", right="Right", power="Power", ok="OK", next="Next", play="Play or pause", home="Home")),
    feats=[("search", "Voice search", "Say it or type it", "Search channels, movies and series together. It works by voice too, and forgives small spelling mistakes."),
           ("wave", "Weak internet", "Steady on weak internet", "Quality follows your connection speed, and after a drop it reconnects by itself."),
           ("sync", "Sync", "All your devices in step", "Favourites and continue watching stay the same on your phone, TV and computer."),
           ("play", "Full player", "A player with everything", "Subtitles, audio language, speed, sleep timer, automatic next episode and picture-in-picture."),
           ("home", "Smart home", "A home screen that knows you", "Continue watching, the newest titles, today’s matches and a pick for tonight, all on the first screen."),
           ("live", "Code transfer", "On your TV with 6 digits", "Add the account on your phone and enter the code from the TV. No typing with a remote.")],
    faq=[("Does it come with channels?", "No, and no movies either. Vitro is only a player: you add the list from a service you already have."),
         ("Which services does it work with?", "Any service that gives you Xtream Codes details or an M3U link."),
         ("Will it run on my TV?", "Yes, if it runs Android TV or Google TV. There is no Samsung or LG version yet."),
         ("Where are my account details kept?", "On your own device. Your password is never sent for syncing."),
         ("Is there an iPhone version?", "Not yet. Vitro is currently for Android, Android TV and Windows."),
         ("Which languages does it speak?", "Persian, English, Arabic, Turkish, Russian, Spanish, French and German."),
         ("How does it update?", "The app tells you when there is a new version. Your accounts and favourites stay in place.")]),
}
e = html.escape
FILES = ["Vitro.apk", "Vitro-Setup.exe"]


def use(i):
    return f'<svg aria-hidden="true"><use href="#{i}"/></svg>'


def page(lang):
    t = T[lang]
    url, a = SITE + t["path"], t["up"] + "assets/"
    tv = dict(t["tv"], pic=a, feats=[["i-" + f[0], *f[1:]] for f in t["feats"]], faq=t["faq"][:4],
              dl=[[*d, DL + f] for d, f in zip(t["tv"]["dl"], FILES)])
    strings = json.dumps(tv, ensure_ascii=False).replace("<", "\\u003c")
    ld = json.dumps({"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "Vitro", "url": url,
                     "description": t["desc"], "applicationCategory": "MultimediaApplication",
                     "operatingSystem": "Android 6+, Android TV, Windows", "image": SITE + "assets/og.jpg"}, ensure_ascii=False)
    steps = "".join(f"<li><b>{e(h)}</b><span>{e(p)}</span></li>" for h, p in t["steps"])
    feats = "".join(f'<li>{use("i-" + i)}<h3>{e(h)}</h3><p>{e(p)}</p></li>' for i, _, h, p in t["feats"])
    cards = "".join(f'<div><h3>{e(h)}</h3><p>{e(p)}</p><p class="s">{e(s)}</p><a class="f go" href="{DL}{f}">{use("i-down")}{e(b)}</a></div>' for (h, p, s, b), f in zip(t["cards"], FILES))
    faq = "".join(f"<details><summary>{e(q)}</summary><p>{e(x)}</p></details>" for q, x in t["faq"])
    nh, np, nb = t["naviru"]
    return f'''<!DOCTYPE html>
<html lang="{lang}" dir="{t["dir"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(t["title"])}</title>
<meta name="description" content="{e(t["desc"])}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="fa" href="{SITE}">
<link rel="alternate" hreflang="en" href="{SITE}en/">
<meta name="theme-color" content="#33204a">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Vitro">
<meta property="og:title" content="{e(t["title"])}">
<meta property="og:description" content="{e(t["desc"])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}assets/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{a}icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{a}icon.png">
<link rel="preload" href="{a}vazirmatn-extrabold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{a}dragon.jpg" as="image">
<link rel="stylesheet" href="{a}style.css">
<script>document.documentElement.classList.add("js")</script>
<script type="application/ld+json">{ld}</script>
</head>
<body>
{(HERE / "icons.svg").read_text()}<canvas id="am" data-amb width="32" height="18" aria-hidden="true"></canvas>
<a class="lang" href="{t["other"][1]}" lang="{t["other"][2]}">{t["other"][0]}</a>
<div class="room"><div id="tv"><div id="scr"></div><div class="pan"><div class="kn"><div class="knob" id="kc" role="slider" tabindex="0" aria-label="{e(t["kc"])}" aria-valuemin="1" aria-valuemax="6"><i></i></div>{e(t["kc"])}</div><div class="grl"><div class="now" id="now"></div><div class="dots6" id="six"></div></div><div class="kn"><div class="knob" id="kv" role="slider" tabindex="0" aria-label="{e(t["kv"])}" aria-valuemin="0" aria-valuemax="100"><i></i></div>{e(t["kv"])}</div></div></div><div class="rm g" id="rm" role="group" aria-label="{e(t["remote"])}"></div></div>
<div class="book"><a class="tab" href="#manual">{e(t["manual"])}{use("i-down")}</a>
<main class="paper" id="manual">
<h1>{e(t["h1"])}</h1><p class="lead">{e(t["lead"])}</p><ol class="steps">{steps}</ol>
<section id="download"><h2>{e(t["dh"])}</h2><div class="dl">{cards}</div><p class="ver">{e(t["ver"])} <span data-version>{t["vnum"]}</span></p></section>
<section id="features"><h2>{e(t["tv"]["feath"])}</h2><ul class="fl">{feats}</ul></section>
<section class="faq" id="faq"><h2>{e(t["tv"]["faqh"])}</h2>{faq}</section>
<section class="nav-iru"><div><h3>{e(nh)}</h3><p>{e(np)}</p></div><a class="f" href="{NAVIRU}">{e(nb)}</a></section>
<footer><p>{e(t["foot"])}</p><p>{e(t["tv"]["only"])}</p><p>{e(t["made"])}</p></footer>
</main></div>
<script type="application/json" id="strings">{strings}</script>
<script src="{a}tv.js"></script>
</body>
</html>
'''


ICON = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#3fe0c5"/><stop offset="1" stop-color="#5aa9ff"/></linearGradient></defs><rect width="120" height="120" rx="28" fill="#0a1d27"/><g transform="translate(13 12) scale(.8)"><rect x="10" y="20" width="72" height="72" rx="22" fill="url(#g)"/><rect x="36" y="28" width="72" height="72" rx="22" fill="#fff" fill-opacity=".22" stroke="#fff" stroke-opacity=".7" stroke-width="3"/><path d="M63 50 85 64 63 78Z" fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round"/></g></svg>'''

if __name__ == "__main__":
    (OUT / "assets").mkdir(parents=True, exist_ok=True)
    (OUT / "en").mkdir(exist_ok=True)
    (OUT / "index.html").write_text(page("fa"))
    (OUT / "en/index.html").write_text(page("en"))
    (OUT / "assets/icon.svg").write_text(ICON)
    for f in ("style.css", "tv.js"):
        shutil.copy(HERE / f, OUT / "assets" / f)
    (OUT / ".nojekyll").touch()
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE}sitemap.xml\n")
    (OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        + "".join(f"<url><loc>{SITE}{T[l]['path']}</loc></url>" for l in T) + "</urlset>\n")
