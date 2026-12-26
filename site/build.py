#!/usr/bin/env python3
"""Builds the Vitro website into docs/ (Persian at /, English at /en/).

Edit the texts below, style.css, main.js or scenes.svg, then run:  python3 site/build.py
"""
import html, json, pathlib, shutil

SITE = "https://vitroplayer.com/"
VERSION = "1.0.33"  # shown until the page has read the newest one from update.json
DL = "https://github.com/mrcaeed/vitro-updates/releases/latest/download/"
NAVIRU = "https://godl.asia/vitro?ref=vitro_landing"

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / "docs"

T = {
"fa": dict(
    dir="rtl", path="", up="", other=("English", "en/", "en"),
    title="Vitro | پلیر IPTV برای اندروید، تلویزیون و ویندوز",
    desc="Vitro پلیر شیشه‌ای و روان برای لیست‌های Xtream و M3U خودت است. ادامه تماشا، علاقه‌مندی‌ها، جست‌وجوی فارسی و تصویر در تصویر، روی گوشی، اندروید تی‌وی و ویندوز.",
    skip="رفتن به متن", nav=[("features", "امکانات"), ("download", "دانلود"), ("faq", "سؤال‌ها")],
    h1="پلیری که یادش می‌ماند کجا بودی",
    lead="لیست Xtream یا M3U خودت را وارد کن. کانال‌های زنده، فیلم‌ها و سریال‌هایت را روی گوشی، تلویزیون یا کامپیوتر ببین و هر فیلم و قسمت را از همان‌جا که مانده بودی ادامه بده.",
    android="دانلود برای اندروید", windows="دانلود برای ویندوز", ver="نسخه", vnum="۱.۰.۳۳",
    rail=["جست‌وجو", "خانه", "زنده", "فیلم", "سریال", "علاقه‌مندی"],
    hi="عصر بخیر", cont="ادامه سریال · فصل ۲ قسمت ۵", show="شهر بی‌خواب", left="۱۸ دقیقه",
    livet="زنده‌های اخیر", live="زنده",
    chans=[("خبر ۲۴", "خ", "#3fe0c5"), ("ورزش ۱", "و", "#ff7a59"), ("مستند", "م", "#5aa9ff"), ("موسیقی", "م", "#f2c14e")],
    contm="ادامه فیلم‌ها", conts="ادامه سریال‌ها",
    films=["مرز آبی", "قلعه شنی", "خانه‌ای در برف", "مدار نهم", "شهر بی‌خواب", "نیمه دوم"],
    note="نام‌ها و تصویرهای داخل صفحه‌ها نمونه است.",
    ownh="Vitro فقط پلیر است",
    ownp="هیچ کانال، فیلم یا لیستی داخل Vitro نیست و چیزی هم نمی‌فروشد. تو لیست سرویسی را که خودت داری وارد می‌کنی و مشخصاتش فقط روی دستگاه خودت می‌ماند.",
    fh="برای لیست‌های بزرگ و تماشای هرروزه",
    f1=("بین همه چیز، یک‌جا بگرد", "با تایپ هر حرف، نتیجه‌ها می‌آیند. می‌توانی فقط داخل یک دسته بگردی یا هم‌زمان بین کانال‌ها، فیلم‌ها و سریال‌ها. فرق «ی» و «ي» یا نیم‌فاصله هم مشکلی درست نمی‌کند. همین‌جا امتحانش کن."),
    q="مثلاً: شهر، زنده، فیلم", ql="جست‌وجو در لیست نمونه", none="چیزی پیدا نشد. «شهر» یا «زنده» را امتحان کن.",
    kinds=["سریال", "فیلم", "پخش زنده"],
    f2=("پلیری با همه دکمه‌های لازم", "ده ثانیه عقب و جلو، قسمت بعد و قبل، سرعت پخش، زیرنویس و زبان صدا. با تصویر در تصویر، پخش در پنجره کوچک ادامه دارد و تایمر خواب خودش پخش را می‌بندد."),
    pl=["سرعت ۱٫۲۵×", "زیرنویس", "تایمر خواب"], ep="فصل ۲ · قسمت ۵",
    f3=("با یک کد، از گوشی به تلویزیون", "تایپ لینک و رمز با ریموت سخت است. اکانت را روی گوشی وارد کن، کد ۶ رقمی تلویزیون را بزن و اکانت‌ها و علاقه‌مندی‌ها از طریق وای‌فای خانه منتقل می‌شوند."),
    tvs="این کد را در گوشی وارد کن", phs="ارسال به تلویزیون",
    f4=("رنگ شیشه را خودت انتخاب کن", "هفت رنگ، با حالت تیره، روشن یا خودکار. یکی را بزن تا رنگ همین صفحه هم عوض شود."),
    colors=["فیروزه‌ای", "آبی", "مرجانی", "طلایی", "صورتی", "لیمویی", "یاسی"], colorl="رنگ شیشه",
    more=[("چند اکانت، جدا از هم", "علاقه‌مندی و تاریخچه هر اکانت جداست و با عوض شدن آدرس سرور پاک نمی‌شود."),
          ("علاقه‌مندی‌ها با ترتیب خودت", "کانال، فیلم و سریال در یک صفحه، با ترتیبی که خودت می‌چینی."),
          ("«چی ببینم؟»", "وقتی نمی‌توانی انتخاب کنی، Vitro از لیست خودت یکی را پیشنهاد می‌دهد."),
          ("قسمت بعد، خودکار", "آخر هر قسمت، کارت قسمت بعد می‌آید و پخش ادامه پیدا می‌کند."),
          ("هماهنگ با ریموت", "روی تلویزیون، همه بخش‌ها با ریموت کار می‌کند و مورد انتخاب‌شده واضح دیده می‌شود."),
          ("آپدیت از داخل اپ", "نسخه تازه را خود Vitro خبر می‌دهد و نصب می‌کند.")],
    dh="Vitro را نصب کن",
    steps=[("نصب کن", "فایل دستگاهت را از پایین همین بخش بگیر."), ("لیستت را وارد کن", "مشخصات Xtream یا لینک M3U سرویس خودت."), ("تماشا کن", "از دفعه بعد، صفحه خانه ادامه تماشا را نشان می‌دهد.")],
    ah="اندروید و اندروید تی‌وی", ap="یک فایل APK برای گوشی، تبلت، تلویزیون و باکس اندرویدی. اندروید ۶ به بالا.",
    as_="اگر اندروید اجازه نصب خواست، آن را فقط برای همان مرورگر روشن کن. روی تلویزیون، فایل را با مرورگر تلویزیون یا فلش نصب کن.",
    wh="ویندوز", wp="نصب‌کننده کامل برای ویندوز ۶۴ بیتی. پلیر داخلش است و برنامه دیگری لازم نیست.",
    ws="نصب‌کننده هنوز امضای دیجیتال ندارد و ممکن است ویندوز هشدار «ناشر ناشناس» بدهد. فقط از همین صفحه دانلودش کن.",
    nh="اتصال امن موقع تماشا", np="Naviru اتصالت را رمزنگاری می‌کند؛ روی وای‌فای عمومی یا اینترنت ناپایدار به کار می‌آید. تست رایگان دارد و کد VITRO پنج درصد تخفیف می‌دهد.", nb="امتحان رایگان Naviru",
    qh="سؤال‌های پرتکرار",
    faq=[("Vitro کانال یا فیلم هم دارد؟", "نه. Vitro فقط پلیر است. محتوا را سرویسی می‌دهد که خودت اشتراکش را داری."),
         ("با چه سرویس‌هایی کار می‌کند؟", "با هر سرویسی که مشخصات ورود Xtream Codes یا لینک M3U بدهد."),
         ("روی تلویزیون من نصب می‌شود؟", "اگر تلویزیون یا باکست Android TV یا Google TV دارد، بله. نسخه سامسونگ و ال‌جی فعلاً نداریم."),
         ("برای آیفون هم هست؟", "فعلاً نه. Vitro الان برای اندروید، اندروید تی‌وی و ویندوز است."),
         ("مشخصات اکانتم کجا ذخیره می‌شود؟", "فقط روی دستگاه خودت. وقتی خودت بخواهی، از طریق وای‌فای خانه به دستگاه دیگرت منتقل می‌شود."),
         ("چطور آپدیت می‌شود؟", "وقتی نسخه تازه بیاید، خود اپ خبر می‌دهد. اکانت‌ها و علاقه‌مندی‌ها سر جایشان می‌مانند.")],
    foot="Vitro یک پلیر رسانه است و هیچ محتوایی ارائه، میزبانی یا فروش نمی‌دهد. مسئولیت قانونی بودن لیست‌های پخش با کاربر است.",
    made="ساخته‌شده توسط تیم Naviru"),
"en": dict(
    dir="ltr", path="en/", up="../", other=("فارسی", "../", "fa"),
    title="Vitro | IPTV player for Android, Android TV and Windows",
    desc="Vitro is a smooth, glassy player for your own Xtream and M3U lists, with continue watching, favourites, fast search and picture-in-picture on phones, Android TV and Windows.",
    skip="Skip to content", nav=[("features", "Features"), ("download", "Download"), ("faq", "Questions")],
    h1="The player that remembers where you left off",
    lead="Add your own Xtream or M3U list. Watch your live channels, movies and series on a phone, TV or computer, and pick up every film and episode where you stopped.",
    android="Download for Android", windows="Download for Windows", ver="Version", vnum=VERSION,
    rail=["Search", "Home", "Live", "Movies", "Series", "Favourites"],
    hi="Good evening", cont="Continue series · S2 E5", show="Sleepless City", left="18 min",
    livet="Recent channels", live="Live",
    chans=[("News 24", "N", "#3fe0c5"), ("Sport 1", "S", "#ff7a59"), ("Documentary", "D", "#5aa9ff"), ("Music", "M", "#f2c14e")],
    contm="Continue movies", conts="Continue series",
    films=["Blue Border", "Sand Castle", "House in the Snow", "Ninth Orbit", "Sleepless City", "Second Half"],
    note="Names and pictures inside the screens are samples.",
    ownh="Vitro is only a player",
    ownp="There are no channels, movies or lists inside Vitro, and it sells none. You add the list from a service you already have, and its details stay on your device.",
    fh="Built for big lists and everyday watching",
    f1=("Search everything in one place", "Results appear with every letter you type. Search inside one category, or across channels, movies and series together. Try it here."),
    q="Try: city, live, movie", ql="Search the sample list", none="Nothing found. Try “city” or “live”.",
    kinds=["Series", "Movie", "Live"],
    f2=("Every control you need", "Skip ten seconds, change episode, set the speed, pick subtitles and audio language. Picture-in-picture keeps playing in a small window, and the sleep timer stops playback for you."),
    pl=["Speed 1.25×", "Subtitles", "Sleep timer"], ep="Season 2 · Episode 5",
    f3=("From phone to TV with one code", "Typing links and passwords with a remote is hard. Add the account on your phone, enter the 6-digit code from the TV, and your accounts and favourites move over your home Wi-Fi."),
    tvs="Enter this code on your phone", phs="Send to TV",
    f4=("Choose the colour of the glass", "Seven colours, in dark, light or automatic mode. Pick one and this page changes too."),
    colors=["Aqua", "Blue", "Coral", "Gold", "Pink", "Lime", "Lilac"], colorl="Glass colour",
    more=[("Separate accounts", "Each account has its own favourites and history, and changing the server address does not erase them."),
          ("Favourites in your order", "Channels, movies and series on one page, arranged the way you like."),
          ("“What should I watch?”", "When you can’t decide, Vitro picks something from your own list."),
          ("Next episode, automatically", "A card for the next episode appears at the end and playback carries on."),
          ("Made for the remote", "On a TV everything works with the remote, and the selected item is easy to see."),
          ("Updates inside the app", "Vitro tells you about a new version and installs it.")],
    dh="Install Vitro",
    steps=[("Install", "Get the file for your device below."), ("Add your list", "Your service’s Xtream details or M3U link."), ("Watch", "Next time, the home screen shows what to continue.")],
    ah="Android and Android TV", ap="One APK for phones, tablets, TVs and Android boxes. Android 6 or newer.",
    as_="If Android asks for permission to install, allow it for that browser only. On a TV, install the file from the TV’s browser or a USB stick.",
    wh="Windows", wp="A complete installer for 64-bit Windows. The player is included, so you need nothing else.",
    ws="The installer is not digitally signed yet, so Windows may warn about an unknown publisher. Download it only from this page.",
    nh="A private connection while you watch", np="Naviru encrypts your connection, which helps on public Wi-Fi or an unstable line. There is a free trial, and the code VITRO takes 5% off.", nb="Try Naviru free",
    qh="Common questions",
    faq=[("Does Vitro include channels or movies?", "No. Vitro is only a player. The content comes from a service you subscribe to yourself."),
         ("Which services does it work with?", "Any service that gives you Xtream Codes login details or an M3U link."),
         ("Will it run on my TV?", "Yes, if your TV or box runs Android TV or Google TV. There is no Samsung or LG version yet."),
         ("Is there an iPhone version?", "Not yet. Vitro is currently for Android, Android TV and Windows."),
         ("Where are my account details stored?", "Only on your own device. When you ask for it, they move to your other device over your home Wi-Fi."),
         ("How does it update?", "The app tells you when there is a new version. Your accounts and favourites stay in place.")],
    foot="Vitro is a media player. It does not provide, host or sell any content. Users are responsible for the legality of the playlists they add.",
    made="Made by the Naviru team"),
}
ARTS = ["sea", "dune", "snow", "space", "city", "pitch"]
COLORS = ["#3fe0c5", "#5aa9ff", "#ff7a59", "#f2c14e", "#ff8fb1", "#a8e06b", "#b59cff"]
e = html.escape


def use(i, cls=""):
    return f'<svg{f" class={cls}" if cls else ""} aria-hidden="true"><use href="#{i}"/></svg>'


def art(i):
    return f'<div class="art">{use(i)}</div>'


def bar(p):
    return f'<span class="bar" style="--p:{p}%"></span>'


def page(lang):
    t = T[lang]
    url = SITE + t["path"]
    a = t["up"] + "assets/"
    s, m, l = t["kinds"]
    kinds = [m, m, m, s, s, l]
    items = [dict(name=t["show"], kind=s, art="city")]
    items += [dict(name=c[0], kind=l, art=x) for c, x in zip(t["chans"][:2], ["city", "pitch"])]
    items += [dict(name=n, kind=k, art=x) for n, k, x in zip(t["films"], kinds, ARTS) if n != t["show"]]
    strings = json.dumps(dict(items=items, none=t["none"]), ensure_ascii=False).replace("<", "\\u003c")
    ld = json.dumps({"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "Vitro", "url": url,
                     "description": t["desc"], "applicationCategory": "MultimediaApplication",
                     "operatingSystem": "Android 6+, Android TV, Windows", "image": SITE + "assets/og.png"}, ensure_ascii=False)
    now = f'''<div class="now">{e(t["cont"])}<b>{e(t["show"])}</b><div class="go"><i>{use("i-play")}</i>{bar(64)}<span>{e(t["left"])}</span></div></div>'''
    icons = ["i-search", "i-home", "i-live", "i-film", "i-series", "i-heart"]
    rail = "".join(f'<span{" class=on" if i == 1 else ""}><i>{use(ic)}</i>{e(n)}</span>' for i, (ic, n) in enumerate(zip(icons, t["rail"])))
    chans = "".join(f'<div class="ch"><i style="--c:{c}">{e(g)}</i><span>{e(n)}<small>{e(t["live"])}</small></span></div>' for n, g, c in t["chans"])
    films = "".join(f'<div{" class=f" if i == 0 else ""}>{art(x)}{e(n)}{bar(p)}</div>' for i, (n, x, p) in enumerate(zip(t["films"], ARTS, [70, 35, 55, 20, 64, 85])))
    tabs = "".join(f'<i{" class=on" if i == 0 else ""}>{use(x)}</i>' for i, x in enumerate(icons[1:]))
    btns = f'''<a class="btn main" href="{DL}Vitro.apk">{use("i-down")}{e(t["android"])}</a><a class="btn" href="{DL}Vitro-Setup.exe">{use("i-down")}{e(t["windows"])}</a>'''
    dots = "".join(f'<button type="button" data-c="{c}" aria-pressed="{"true" if i == 0 else "false"}"><i style="--c:{c}"></i>{e(n)}</button>' for i, (c, n) in enumerate(zip(COLORS, t["colors"])))
    li = lambda rows: "".join(f"<li><b>{e(h)}</b>{e(p)}</li>" for h, p in rows)
    feat = lambda f, pic: f'<div class="feat"><div><h3>{e(f[0])}</h3><p>{e(f[1])}</p></div>{pic}</div>'
    # .feat:nth-of-type counts siblings, so the four features share one wrapper.
    feats = "".join([
        feat(t["f1"], f'<div class="pane"><label class="field">{use("i-search")}<input id="q" type="search" autocomplete="off" placeholder="{e(t["q"])}" aria-label="{e(t["ql"])}"></label><ul class="hits" id="hits" aria-live="polite"></ul></div>'),
        feat(t["f2"], f'<div class="player" aria-hidden="true">{use("city")}<div class="pt"><span dir="auto">{e(t["show"])}</span><span dir="auto">{e(t["ep"])}</span></div><div class="pc"><i>{use("i-prev")}</i><i>−10</i><i class="big">{use("i-pause")}</i><i>+10</i><i>{use("i-next")}</i></div><div class="pb"><span>24:10</span>{bar(58)}<span>42:05</span></div><div class="pl">{"".join(f"<span dir=auto>{e(x)}</span>" for x in t["pl"])}</div></div>'),
        feat(t["f3"], f'<div class="xfer" aria-hidden="true"><div class="a"><span class="code">482 916</span><small>{e(t["tvs"])}</small></div>{use("i-down")}<div class="b"><span class="code">482 916</span><small>{e(t["phs"])}</small></div></div>'),
        feat(t["f4"], f'<div class="pane"><div class="dots" role="group" aria-label="{e(t["colorl"])}">{dots}</div></div>'),
    ])
    faq = "".join(f"<details{' open' if i == 0 else ''}><summary>{e(q)}</summary><p>{e(x)}</p></details>" for i, (q, x) in enumerate(t["faq"]))
    nav = "".join(f'<a class="l" href="#{i}">{e(n)}</a>' for i, n in t["nav"])
    return f'''<!DOCTYPE html>
<html lang="{lang}" dir="{t["dir"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(t["title"])}</title>
<meta name="description" content="{e(t["desc"])}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="fa" href="{SITE}">
<link rel="alternate" hreflang="en" href="{SITE}en/">
<meta name="theme-color" content="#061218">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Vitro">
<meta property="og:title" content="{e(t["title"])}">
<meta property="og:description" content="{e(t["desc"])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}assets/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{a}icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{a}icon.png">
<link rel="preload" href="{a}vazirmatn-extrabold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{a}style.css">
<script type="application/ld+json">{ld}</script>
</head>
<body>
{(HERE / "scenes.svg").read_text()}
<a class="skip" href="#main">{e(t["skip"])}</a>
<header><nav><a class="brand" href="#main">{use("mark")}Vitro</a>{nav}<a class="lang" href="{t["other"][1]}" lang="{t["other"][2]}">{t["other"][0]}</a></nav></header>
<main id="main">
<section class="band hero">
<div class="say"><h1>{e(t["h1"])}</h1><div><p>{e(t["lead"])}</p><div class="cta">{btns}</div><p class="ver">{e(t["ver"])} <span data-version>{t["vnum"]}</span></p></div></div>
<div class="stage" aria-hidden="true">
<div class="tv"><div class="set"><div class="ui">
<div class="rail">{use("mark")}{rail}</div>
<div class="main-col"><div class="hi">{e(t["hi"])}</div>
<div class="row1"><div class="art">{use("city")}{now}</div><div class="live"><b>{e(t["livet"])}</b>{chans}</div></div>
<div class="sec">{e(t["contm"])}</div><div class="posters">{films}</div></div>
</div></div><div class="foot"></div></div>
<div class="phone"><div class="body"><div class="ph"><div class="top">{use("mark")}Vitro<i>{use("i-search")}</i></div>
<div class="art hero-art">{use("city")}{now}</div><div class="sec">{e(t["conts"])}</div><div class="two">{art("space")}{art("sea")}</div><div class="tabs">{tabs}</div></div></div></div>
</div>
<p class="note">{e(t["note"])}</p>
</section>
<section class="band own"><div><h2>{e(t["ownh"])}</h2><p>{e(t["ownp"])}</p></div></section>
<section class="band" id="features"><h2>{e(t["fh"])}</h2><div>{feats}</div><ul class="more">{li(t["more"])}</ul></section>
<section class="band get" id="download"><h2>{e(t["dh"])}</h2><ol class="steps">{li(t["steps"])}</ol>
<div class="dl"><div><h3>{e(t["ah"])}</h3><p>{e(t["ap"])}</p><p class="s">{e(t["as_"])}</p><a class="btn main" href="{DL}Vitro.apk">{use("i-down")}{e(t["android"])}</a></div>
<div><h3>{e(t["wh"])}</h3><p>{e(t["wp"])}</p><p class="s">{e(t["ws"])}</p><a class="btn main" href="{DL}Vitro-Setup.exe">{use("i-down")}{e(t["windows"])}</a></div></div>
<p class="ver">{e(t["ver"])} <span data-version>{t["vnum"]}</span></p></section>
<section class="band nav-iru"><div><h3>{e(t["nh"])}</h3><p>{e(t["np"])}</p></div><a class="btn" href="{NAVIRU}">{e(t["nb"])}</a></section>
<section class="band faq" id="faq"><h2>{e(t["qh"])}</h2><div>{faq}</div></section>
</main>
<footer><a class="brand" href="#main" style="text-decoration:none;color:#fff">{use("mark")}Vitro</a><p>{e(t["foot"])}</p><span>{e(t["made"])}</span></footer>
<script type="application/json" id="strings">{strings}</script>
<script src="{a}main.js"></script>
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
    for f in ("style.css", "main.js"):
        shutil.copy(HERE / f, OUT / "assets" / f)
    (OUT / ".nojekyll").touch()
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE}sitemap.xml\n")
    (OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        + "".join(f"<url><loc>{SITE}{T[l]['path']}</loc></url>" for l in T) + "</urlset>\n")
