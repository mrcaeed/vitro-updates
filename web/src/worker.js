// Relays an account's *lists* (small JSON) so an https page can read http-only
// Xtream servers. It never relays video and never stores or logs anything.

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
const SOURCE = "https://raw.githubusercontent.com/mrcaeed/vitro-updates/main/web/public";
const TYPES = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8",
  svg: "image/svg+xml", png: "image/png", woff2: "font/woff2", webmanifest: "application/manifest+json",
};

async function page(pathname) {
  const name = pathname === "/" ? "index.html" : pathname.slice(1);
  const type = TYPES[name.match(/^[\w-]+\.(\w+)$/)?.[1]];
  if (!type) return reply(404, { error: "not_found" });
  const file = await fetch(`${SOURCE}/${name}`, { cf: { cacheEverything: true, cacheTtl: 300 } });
  if (!file.ok) return reply(file.status === 404 ? 404 : 502, { error: "page" });
  return new Response(file.body, {
    headers: { "content-type": type, "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" },
  });
}

/** Builds the player_api.php address, or returns { error }. */
export function target(body) {
  const { server, username, password, action = "", params = {} } = body ?? {};
  if (![server, username, password].every((v) => typeof v === "string" && v)) return { error: "missing" };
  if (!ACTIONS.has(action)) return { error: "action" };
  let base;
  try { base = new URL(server); } catch { return { error: "address" }; }
  if (!/^https?:$/.test(base.protocol)) return { error: "address" };
  // Cloudflare Workers cannot fetch bare IP addresses.
  if (isIp(base.hostname)) return { error: "ip_host" };
  if (isLocal(base.hostname)) return { error: "address" };
  const url = new URL("/player_api.php", base.origin);
  url.searchParams.set("username", username);
  url.searchParams.set("password", password);
  if (action) url.searchParams.set("action", action);
  for (const p of PARAMS) if (params[p] != null) url.searchParams.set(p, String(params[p]));
  return { url };
}

export default {
  async fetch(request, env) {
    const here = new URL(request.url);
    if (here.pathname !== "/api/xtream") {
      if (here.pathname.startsWith("/api/")) return reply(404, { error: "not_found" });
      return env.ASSETS ? env.ASSETS.fetch(request) : page(here.pathname);
    }
    if (request.method !== "POST") return reply(405, { error: "method" });
    // Only our own page may use the relay.
    if (request.headers.get("origin") !== here.origin) return reply(403, { error: "origin" });

    let body;
    try { body = await request.json(); } catch { return reply(400, { error: "missing" }); }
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
