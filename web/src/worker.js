// Relays an account's *lists* (small JSON) so an https page can read http-only
// Xtream servers. It never relays video and never stores or logs anything.
// The check reads only the first bytes of a stream and returns a description.

const ACTIONS = new Set([
  "", "get_live_categories", "get_live_streams", "get_vod_categories", "get_vod_streams",
  "get_series_categories", "get_series", "get_series_info", "get_vod_info", "get_short_epg",
]);
const PARAMS = ["category_id", "series_id", "vod_id", "stream_id", "limit"];
const TIMEOUT_MS = 25_000;

const reply = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
});

const isIp = (host) => /^\d+(\.\d+){3}$/.test(host) || host.startsWith("[");
const isLocal = (host) => !host.includes(".") || /\.(local|internal|localhost)$/.test(host);

// Without an assets binding (pasted into the dashboard), the page comes from this repo.
// It follows the working branch while the iPhone test is going on.
const SOURCE = "https://raw.githubusercontent.com/mrcaeed/vitro-updates/claude/project-thread-pgvqlc/web/public";
const TYPES = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8",
  svg: "image/svg+xml", png: "image/png", woff2: "font/woff2", webmanifest: "application/manifest+json",
};

async function page(pathname) {
  const name = pathname === "/" ? "index.html" : pathname.slice(1);
  const type = TYPES[name.match(/^[\w-]+\.(\w+)$/)?.[1]];
  if (!type) return reply(404, { error: "not_found" });
  const file = await fetch(`${SOURCE}/${name}`, { cf: { cacheEverything: true, cacheTtl: 30 } });
  if (!file.ok) return reply(file.status === 404 ? 404 : 502, { error: "page" });
  return new Response(file.body, {
    headers: { "content-type": type, "cache-control": "no-cache", "x-content-type-options": "nosniff" },
  });
}

/** Checks the account fields and returns { base } or { error }. */
function account(body) {
  const { server, username, password } = body ?? {};
  if (![server, username, password].every((v) => typeof v === "string" && v)) return { error: "missing" };
  let base;
  try { base = new URL(server); } catch { return { error: "address" }; }
  if (!/^https?:$/.test(base.protocol)) return { error: "address" };
  // Cloudflare Workers cannot fetch bare IP addresses.
  if (isIp(base.hostname)) return { error: "ip_host" };
  if (isLocal(base.hostname)) return { error: "address" };
  return { base };
}

/** Builds the player_api.php address, or returns { error }. */
export function target(body) {
  const { base, error } = account(body);
  if (error) return { error };
  const { username, password, action = "", params = {} } = body;
  if (!ACTIONS.has(action)) return { error: "action" };
  const url = new URL("/player_api.php", base.origin);
  url.searchParams.set("username", username);
  url.searchParams.set("password", password);
  if (action) url.searchParams.set("action", action);
  for (const p of PARAMS) if (params[p] != null) url.searchParams.set(p, String(params[p]));
  return { url };
}

// ---- Playback check: looks at the first bytes of a stream and describes them. ----
const PEEK_BYTES = 96 * 1024;
const PEEK_MS = 9_000;
const VIDEO = { 0x01: "mpeg2", 0x02: "mpeg2", 0x1b: "h264", 0x24: "hevc" };
const AUDIO = { 0x03: "mp2", 0x04: "mp2", 0x0f: "aac", 0x11: "aac", 0x81: "ac3", 0x87: "eac3" };

/** Reads the codecs a transport stream announces. */
export function tsCodecs(b) {
  let at = 0;
  while (at + 376 < b.length && !(b[at] === 0x47 && b[at + 188] === 0x47 && b[at + 376] === 0x47)) at++;
  let pmt = -1;
  for (; at + 188 <= b.length && b[at] === 0x47; at += 188) {
    const pid = ((b[at + 1] & 0x1f) << 8) | b[at + 2];
    if (!(b[at + 1] & 0x40) || (pid !== 0 && pid !== pmt)) continue;
    let p = at + 4 + (b[at + 3] & 0x20 ? 1 + b[at + 4] : 0);
    p += 1 + b[p]; // pointer field
    const end = Math.min(p + 3 + (((b[p + 1] & 0x0f) << 8) | b[p + 2]) - 4, at + 188);
    if (pid === 0) {
      for (let i = p + 8; i + 4 <= end; i += 4) {
        if ((b[i] << 8) | b[i + 1]) { pmt = ((b[i + 2] & 0x1f) << 8) | b[i + 3]; break; }
      }
      continue;
    }
    const found = [];
    for (let i = p + 12 + (((b[p + 10] & 0x0f) << 8) | b[p + 11]); i + 5 <= end; i += 5 + (((b[i + 3] & 0x0f) << 8) | b[i + 4])) {
      const name = VIDEO[b[i]] ?? AUDIO[b[i]];
      if (name && !found.includes(name)) found.push(name);
    }
    return found.join("+");
  }
  return "";
}

export function describe(bytes) {
  if (!bytes.length) return { kind: "empty" };
  const text = new TextDecoder().decode(bytes.subarray(0, 16_384));
  if (text.trimStart().startsWith("#EXTM3U")) {
    const uri = text.split(/\r?\n/).find((l) => l && !l.startsWith("#")) ?? "";
    return {
      kind: "playlist",
      parts: !uri ? "none" : /^https?:/i.test(uri) ? uri.split(":")[0].toLowerCase() : "relative",
      codecs: text.match(/CODECS="([^"]+)"/)?.[1] ?? "",
    };
  }
  if (bytes[0] === 0x47 && bytes[188] === 0x47) return { kind: "ts", codecs: tsCodecs(bytes) };
  if (text.slice(4, 8) === "ftyp") return { kind: "mp4", codecs: /hvc1|hev1/.test(text) ? "hevc" : /avc1/.test(text) ? "h264" : "" };
  if (bytes[0] === 0x1a && bytes[1] === 0x45) return { kind: "mkv" };
  return { kind: /^\s*</.test(text) ? "html" : "other" };
}

async function peek(first, partial) {
  const seen = { hops: "" };
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), PEEK_MS);
  try {
    let url = new URL(first);
    let res;
    for (let hop = 0; hop < 5; hop++) {
      const ip = isIp(url.hostname);
      seen.hops += (hop ? ">" : "") + url.protocol.slice(0, -1) + (ip ? "-ip" : "");
      if (ip) return { ...seen, kind: "ip" }; // Workers cannot open it; the phone can.
      if (isLocal(url.hostname)) return { ...seen, kind: "local" };
      res = await fetch(url, {
        redirect: "manual",
        signal: abort.signal,
        headers: { "user-agent": "Vitro/1.0", ...(partial ? { range: `bytes=0-${PEEK_BYTES - 1}` } : {}) },
      });
      const next = res.status >= 300 && res.status < 400 && res.headers.get("location");
      if (!next) break;
      await res.body?.cancel();
      url = new URL(next, url);
    }
    seen.status = res.status;
    seen.cors = res.headers.has("access-control-allow-origin");
    const chunks = [];
    let size = 0;
    const reader = res.body?.getReader();
    while (reader && size < PEEK_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
    }
    reader?.cancel().catch(() => {});
    const bytes = new Uint8Array(size);
    let at = 0;
    for (const c of chunks) { bytes.set(c, at); at += c.length; }
    return { ...seen, ...describe(bytes) };
  } catch {
    return { ...seen, kind: abort.signal.aborted ? "timeout" : "unreachable" };
  } finally {
    clearTimeout(timer);
    abort.abort(); // Frees the account's connection for the phone.
  }
}

async function check(body) {
  const { base, error } = account(body);
  if (error) return reply(400, { error });
  const { kind, id, ext, secure } = body;
  if (!["live", "movie"].includes(kind) || !/^\d+$/.test(id) || !/^\w{2,5}$/.test(ext)) return reply(400, { error: "item" });
  const path = (e) => `/${kind}/${encodeURIComponent(body.username)}/${encodeURIComponent(body.password)}/${id}.${e}`;
  const out = {};
  // One at a time: many accounts allow a single connection.
  for (const e of kind === "live" ? ["m3u8", "ts"] : [ext]) out[e] = await peek(base.origin + path(e), kind === "movie");
  try {
    const s = new URL(secure);
    if (s.protocol === "https:" && s.hostname === base.hostname) {
      const e = kind === "live" ? "m3u8" : ext;
      out[`https ${e}`] = await peek(s.origin + path(e), kind === "movie");
    }
  } catch { /* no https address to try */ }
  return reply(200, out);
}

export default {
  async fetch(request, env) {
    const here = new URL(request.url);
    if (!["/api/xtream", "/api/check"].includes(here.pathname)) {
      if (here.pathname.startsWith("/api/")) return reply(404, { error: "not_found" });
      return env.ASSETS ? env.ASSETS.fetch(request) : page(here.pathname);
    }
    if (request.method !== "POST") return reply(405, { error: "method" });
    // Only our own page may use the relay.
    if (request.headers.get("origin") !== here.origin) return reply(403, { error: "origin" });

    let body;
    try { body = await request.json(); } catch { return reply(400, { error: "missing" }); }
    if (here.pathname === "/api/check") return check(body);
    const { url, error } = target(body);
    if (error) return reply(400, { error });

    let upstream;
    try {
      upstream = await fetch(url, {
        headers: { "user-agent": "Vitro/1.0", accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (e) {
      return reply(502, { error: e?.name === "TimeoutError" ? "timeout" : "unreachable" });
    }
    if (!upstream.ok) return reply(502, { error: "upstream", status: upstream.status });
    if (/^(video|audio|image)\//.test(upstream.headers.get("content-type") ?? "")) return reply(502, { error: "not_json" });
    return new Response(upstream.body, {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
    });
  },
};
