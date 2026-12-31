import { parseAccount, playUrl, safariPlays, secureBase, vlcPlainUrl, vlcUrl } from "./account.js?v=3";

const $ = (id) => document.getElementById(id);
const PAGE = 60;
const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } },
  drop(key) { try { localStorage.removeItem(key); } catch { /* private mode */ } },
};

const ERRORS = {
  missing: "آدرس، نام کاربری و رمز را کامل بنویس.",
  address: "آدرس سرور درست نیست.",
  ip_host: "آدرس این سرور فقط عدد (IP) است و واسطه رایگان به آن وصل نمی‌شود. اگر آدرس دامنه‌ای دارد، آن را بنویس.",
  timeout: "سرور به‌موقع جواب نداد.",
  unreachable: "واسطه نتوانست به سرور وصل شود.",
  not_json: "جواب سرور شبیه Xtream نیست.",
  login: "نام کاربری یا رمز عبور اشتباه است.",
};
const message = (e) => e.code === "upstream" ? `سرور درخواست را رد کرد (کد ${e.status}).` : ERRORS[e.code] ?? "ارتباط برقرار نشد. اینترنت را بررسی کن.";

let account = null;
let info = {};
let user = {};
let kind = "live";
let rows = [];
let shown = PAGE;
let loadId = 0;
let results = store.get("vitro.results2") ?? {};

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const api = (action = "", params = {}, who = account) => post("/api/xtream", { ...who, action, params });

async function post(path, body) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { throw { code: "not_json" }; }
  if (!res.ok) throw { code: data.error, status: data.status };
  return data;
}

// ---- Login ----
async function login(who) {
  const data = await api("", {}, who);
  if (String(data?.user_info?.auth) !== "1") throw { code: "login" };
  account = who;
  info = data.server_info ?? {};
  user = data.user_info ?? {};
  store.set("vitro.account", who);
  delete results.login;
  $("login").hidden = true;
  $("home").hidden = $("logout").hidden = false;
  report();
  await openKind("live");
}

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("error").textContent = "";
  const who = parseAccount($("server").value, $("user").value, $("pass").value);
  if (!who) { $("error").textContent = ERRORS.missing; return; }
  $("enter").disabled = true;
  $("enter").textContent = "در حال ورود…";
  try { await login(who); } catch (err) { results.login = err.code ?? "network"; $("error").textContent = message(err); }
  $("enter").disabled = false;
  $("enter").textContent = "ورود";
});

$("logout").addEventListener("click", () => {
  store.drop("vitro.account");
  store.drop("vitro.results2");
  location.reload();
});

// ---- Lists ----
const API = {
  live: { cats: "get_live_categories", list: "get_live_streams" },
  movie: { cats: "get_vod_categories", list: "get_vod_streams" },
};

async function openKind(next) {
  kind = next;
  const id = ++loadId;
  for (const b of document.querySelectorAll(".tabs button")) b.setAttribute("aria-pressed", b.dataset.kind === kind);
  $("category").replaceChildren();
  rows = [];
  draw("در حال گرفتن دسته‌ها…");
  try {
    const cats = await api(API[kind].cats);
    if (id !== loadId) return;
    const list = Array.isArray(cats) ? cats : [];
    $("category").replaceChildren(...list.map((c) => el("option", { value: c.category_id, textContent: c.category_name || "—" })));
    if (list.length) await openCategory();
    else draw("این بخش در اکانت خالی است.");
  } catch (e) { if (id === loadId) draw(message(e)); }
}

async function openCategory() {
  const id = ++loadId;
  rows = [];
  shown = PAGE;
  draw("در حال گرفتن لیست…");
  try {
    const data = await api(API[kind].list, { category_id: $("category").value });
    if (id !== loadId) return;
    rows = Array.isArray(data) ? data : [];
    draw(rows.length ? "" : "این دسته خالی است.");
  } catch (e) { if (id === loadId) draw(message(e)); }
}

const extOf = (row) => kind === "live" ? "m3u8" : row.container_extension || "mp4";

function draw(status = "") {
  const q = $("search").value.trim().toLowerCase();
  const hits = q ? rows.filter((r) => String(r.name).toLowerCase().includes(q)) : rows;
  $("status").textContent = status || (hits.length ? "" : "چیزی پیدا نشد.");
  $("list").replaceChildren(...hits.slice(0, shown).map((row) => {
    const button = el("button", {}, el("span", { textContent: row.name || "—", dir: "auto" }));
    if (kind === "movie") button.append(el("small", { textContent: extOf(row) }));
    button.addEventListener("click", () => openItem(row));
    return el("li", {}, button);
  }));
  $("more").hidden = hits.length <= shown;
}

for (const b of document.querySelectorAll(".tabs button")) b.addEventListener("click", () => openKind(b.dataset.kind));
$("category").addEventListener("change", openCategory);
$("search").addEventListener("input", () => { shown = PAGE; draw(); });
$("more").addEventListener("click", () => { shown += PAGE; draw(); });

// ---- Playing: first a check of what the server sends, then the ways to play ----
let openId = 0;

async function openItem(row) {
  const id = ++openId;
  const ext = extOf(row);
  const key = `${kind}.${ext}`;
  const at = kind;
  const plain = (e) => playUrl(account.server, account, at, row.stream_id, e);
  // Many servers have https without announcing it, so the default port is worth a try.
  const secure = secureBase(account, info) ?? `https://${new URL(account.server).hostname}`;
  $("title").textContent = row.name || "—";
  $("videoState").textContent = "در حال بررسی این پخش… تا نیم دقیقه طول می‌کشد.";
  $("methods").replaceChildren();
  $("seen").hidden = true;
  $("sheet").showModal();

  let seen = {};
  try {
    seen = await post("/api/check", { ...account, kind: at, id: String(row.stream_id), ext, secure });
    for (const [name, r] of Object.entries(seen)) {
      results[`check ${at} ${name}`] = [r.kind, r.status, r.codecs, r.parts && `parts=${r.parts}`, r.hops, r.cors && "cors"].filter(Boolean).join(" ");
    }
  } catch (e) { results[`check ${at}`] = `failed ${e.code ?? "network"}`; }
  store.set("vitro.results2", results);
  report();
  if (id !== openId || !$("sheet").open) return;
  // Shown in the sheet too, so one screenshot carries the answer.
  $("seen").textContent = $("summary").textContent;
  $("seen").hidden = false;
  $("videoState").textContent = "جواب سرور:";

  const vlc = plain(at === "live" ? "ts" : ext);
  const methods = [method("۱. پخش با VLC", "اپ رایگان VLC باید روی آیفون نصب باشد.", vlcUrl(vlc), `${at}.${at === "live" ? "ts" : ext}.vlc`, vlc),
    method("۱ب. پخش با VLC، لینک دوم", "اگر VLC با دکمه بالا خالی باز شد، این را بزن.", vlcPlainUrl(vlc), `${at}.${at === "live" ? "ts" : ext}.vlc2`)];
  if (safariPlays(ext)) {
    const inline = el("button", { className: "go", textContent: "۲. پخش داخل همین صفحه" });
    inline.addEventListener("click", () => playInline(playUrl(secure, account, at, row.stream_id, ext), key));
    methods.push(el("div", { className: "method" }, inline, el("p", { textContent: "نتیجه‌اش خودکار ثبت می‌شود." })));
    methods.push(method("۳. پخش در صفحه جدا", "پلیر خود آیفون باز می‌شود. بعد برگرد اینجا.", plain(ext), `${key}.safari`));
  }
  $("methods").replaceChildren(...methods);
}

function method(label, hint, href, key, copy) {
  const link = el("a", { className: "go", textContent: label, href, rel: "noreferrer" });
  if (href.startsWith("http")) link.target = "_blank";
  link.addEventListener("click", stopVideo);
  const answers = [["yes", "آره"], ["no", "نه"]].map(([value, text]) => {
    const b = el("button", { textContent: text });
    b.setAttribute("aria-pressed", results[key] === value);
    b.addEventListener("click", () => {
      save(key, value);
      for (const other of answers) other.setAttribute("aria-pressed", other === b);
    });
    return b;
  });
  const box = el("div", { className: "method" }, link, el("p", { textContent: hint }));
  if (copy) {
    const b = el("button", { className: "copy", textContent: "اگر VLC خالی باز شد: کپی لینک پخش" });
    b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(copy); b.textContent = "کپی شد. در VLC: ‏Browse، بعد Open Network Stream"; } catch { b.textContent = "کپی نشد"; }
    });
    box.append(b);
  }
  box.append(el("div", { className: "ask" }, el("span", { textContent: "پخش شد؟" }), ...answers));
  return box;
}

const video = $("video");
let inlineKey = null;
let inlineTimer = 0;

function playInline(url, key) {
  stopVideo();
  inlineKey = `${key}.inline`;
  video.hidden = false;
  video.src = url;
  $("videoState").textContent = "در حال وصل شدن…";
  inlineTimer = setTimeout(() => inlineDone("timeout"), 25_000);
  video.play().catch(() => { /* the error event reports it */ });
}

function inlineDone(result) {
  if (!inlineKey) return;
  clearTimeout(inlineTimer);
  save(inlineKey, result);
  inlineKey = null;
  $("videoState").textContent = result === "yes" ? "پخش شد." : "داخل صفحه پخش نشد. روش بعدی را امتحان کن.";
}

function stopVideo() {
  clearTimeout(inlineTimer);
  inlineKey = null;
  video.pause();
  video.removeAttribute("src");
  video.load();
  video.hidden = true;
}

// currentTime moving means real frames, not just an accepted address.
video.addEventListener("timeupdate", () => { if (video.currentTime > 0) inlineDone(video.videoWidth ? "yes" : "sound-only"); });
video.addEventListener("error", () => { if (video.hasAttribute("src")) inlineDone(`error-${video.error?.code ?? 0}`); });
$("close").addEventListener("click", () => $("sheet").close());
$("sheet").addEventListener("close", () => { openId++; stopVideo(); });

// ---- Report: no server name, no account ----
function save(key, value) {
  results[key] = value;
  store.set("vitro.results2", results);
  report();
}

function report() {
  const ios = navigator.userAgent.match(/(?:iPhone )?OS (\d+[_.]\d+)/)?.[1].replace("_", ".") ?? "?";
  const browser = navigator.userAgent.match(/Version\/([\d.]+)/)?.[1] ?? "?";
  const lines = [
    "Vitro test 3",
    `iOS ${ios}, Safari ${browser}, home screen: ${navigator.standalone ? "yes" : "no"}`,
    `server: ${new URL(account.server).protocol.slice(0, -1)}, https port: ${info.https_port || "none"}`,
    `formats: ${[].concat(user.allowed_output_formats ?? "?").join(",")}, connections: ${user.active_cons ?? "?"}/${user.max_connections ?? "?"}`,
    ...Object.entries(results).map(([k, v]) => `${k}: ${v}`),
  ];
  $("summary").textContent = lines.join("\n");
}

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("summary").textContent);
    $("copy").textContent = "کپی شد";
  } catch { getSelection().selectAllChildren($("summary")); }
});

// ---- Start ----
const saved = store.get("vitro.account");
if (saved) {
  $("server").value = saved.server;
  $("user").value = saved.username;
  $("pass").value = saved.password;
  $("form").requestSubmit();
}
