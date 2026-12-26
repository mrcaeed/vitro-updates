import { parseAccount, playUrl, safariPlays, secureBase, vlcUrl } from "./account.js";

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
let kind = "live";
let rows = [];
let shown = PAGE;
let loadId = 0;
let results = store.get("vitro.results") ?? {};

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function api(action = "", params = {}, who = account) {
  const res = await fetch("/api/xtream", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...who, action, params }),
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
  store.drop("vitro.results");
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

// ---- Playing: three ways, each reported ----
function openItem(row) {
  const ext = extOf(row);
  const key = `${kind}.${ext}`;
  const plain = playUrl(account.server, account, kind, row.stream_id, ext);
  // Many servers have https without announcing it, so the default port is worth a try.
  const secure = secureBase(account, info) ?? `https://${new URL(account.server).hostname}`;
  $("title").textContent = row.name || "—";
  $("videoState").textContent = "";
  const methods = [];

  if (safariPlays(ext)) {
    const inline = el("button", { className: "go", textContent: "۱. پخش داخل همین صفحه" });
    inline.addEventListener("click", () => playInline(playUrl(secure, account, kind, row.stream_id, ext), key));
    methods.push(el("div", { className: "method" }, inline, el("p", { textContent: "بهترین حالت است. نتیجه‌اش خودکار ثبت می‌شود." })));
    methods.push(method("۲. پخش در صفحه جدا", "پلیر خود آیفون باز می‌شود. بعد برگرد اینجا.", plain, `${key}.safari`));
  } else {
    methods.push(el("p", { className: "note", textContent: `Safari فایل ${ext} را پخش نمی‌کند، پس این یکی فقط با VLC باز می‌شود.` }));
  }
  methods.push(method("۳. پخش با VLC", "اپ رایگان VLC باید روی آیفون نصب باشد.", vlcUrl(plain), `${key}.vlc`));
  $("methods").replaceChildren(...methods);
  $("sheet").showModal();
}

function method(label, hint, href, key) {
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
  return el("div", { className: "method" }, link, el("p", { textContent: hint }),
    el("div", { className: "ask" }, el("span", { textContent: "پخش شد؟" }), ...answers));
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
$("sheet").addEventListener("close", stopVideo);

// ---- Report: no server name, no account ----
function save(key, value) {
  results[key] = value;
  store.set("vitro.results", results);
  report();
}

function report() {
  const ios = navigator.userAgent.match(/(?:iPhone )?OS (\d+[_.]\d+)/)?.[1].replace("_", ".") ?? "?";
  const browser = navigator.userAgent.match(/Version\/([\d.]+)/)?.[1] ?? "?";
  const lines = [
    `iOS ${ios}, Safari ${browser}, home screen: ${navigator.standalone ? "yes" : "no"}`,
    `server: ${new URL(account.server).protocol.slice(0, -1)}, https port: ${info.https_port || "none"}`,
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
