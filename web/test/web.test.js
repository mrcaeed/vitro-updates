import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import worker, { describe, target, tsCodecs } from "../src/worker.js";
import { parseAccount, playUrl, safariPlays, secureBase, vlcPlainUrl, vlcUrl } from "../public/account.js";

const acc = { server: "http://tv.example.com:8080", username: "a b", password: "p&1" };

test("reads an address or a whole playlist link", () => {
  assert.deepEqual(parseAccount("tv.example.com:8080/", " u ", "p"), { server: "http://tv.example.com:8080", username: "u", password: "p" });
  assert.deepEqual(parseAccount("http://tv.example.com:8080/get.php?username=u&password=p&type=m3u_plus"),
    { server: "http://tv.example.com:8080", username: "u", password: "p" });
  assert.equal(parseAccount("tv.example.com"), null);
});

test("builds play addresses", () => {
  assert.equal(secureBase(acc, { https_port: "8443" }), "https://tv.example.com:8443");
  assert.equal(secureBase(acc, { https_port: "443" }), "https://tv.example.com");
  assert.equal(secureBase(acc, { https_port: "" }), null);
  const url = playUrl(acc.server, acc, "live", 7, "m3u8");
  assert.equal(url, "http://tv.example.com:8080/live/a%20b/p%261/7.m3u8");
  assert.equal(new URL(vlcUrl(url)).searchParams.get("url"), url);
  assert.equal(new URL(vlcPlainUrl(url)).href, "vlc://tv.example.com:8080/live/a%20b/p%261/7.m3u8");
  assert.ok(safariPlays("MP4") && !safariPlays("mkv"));
});

test("relay only reaches player_api on public hosts", () => {
  assert.equal(target({ ...acc, action: "get_live_streams", params: { category_id: 3, evil: 1 } }).url.href,
    "http://tv.example.com:8080/player_api.php?username=a+b&password=p%261&action=get_live_streams&category_id=3");
  assert.equal(target({ ...acc, action: "x" }).error, "action");
  assert.equal(target({ ...acc, server: "http://10.0.0.1" }).error, "ip_host");
  assert.equal(target({ ...acc, server: "http://localhost" }).error, "address");
  assert.equal(target({ ...acc, server: "ftp://a.com" }).error, "address");
});

test("relay refuses other sites", async () => {
  const call = (origin) => worker.fetch(new Request("https://vitro.example/api/xtream", { method: "POST", headers: { origin }, body: "{}" }), {});
  assert.equal((await call("https://other.example")).status, 403);
  assert.equal((await call("https://vitro.example")).status, 400);
});

test("serves the page from the repo without an assets binding", async (t) => {
  const asked = [];
  t.mock.method(globalThis, "fetch", async (url) => { asked.push(String(url)); return new Response("ok"); });
  const get = (path) => worker.fetch(new Request("https://vitro.example" + path), {});
  assert.match((await get("/")).headers.get("content-type"), /text\/html/);
  assert.match((await get("/app.js?v=3")).headers.get("content-type"), /javascript/);
  assert.equal((await get("/x/../../secret")).status, 404);
  assert.deepEqual(asked.map((u) => u.split("/").pop()), ["index.html", "app.js"]);
});

test("describes what a server sends", () => {
  const text = (t) => describe(new TextEncoder().encode(t));
  assert.equal(describe(new Uint8Array()).kind, "empty");
  assert.deepEqual(text("#EXTM3U\n#EXTINF:10,\n/hls/1.ts\n"), { kind: "playlist", parts: "relative", codecs: "" });
  assert.equal(text("#EXTM3U\n#EXTINF:10,\nhttp://a.com/1.ts\n").parts, "http");
  assert.equal(text("<html>").kind, "html");
  for (const name of ["h264", "hevc"]) {
    const bytes = readFileSync(new URL(`../fixtures/${name}.mpegts`, import.meta.url));
    assert.deepEqual(describe(bytes), { kind: "ts", codecs: `${name}+aac` });
    assert.equal(tsCodecs(bytes.subarray(50)), `${name}+aac`);
  }
});

test("check frees each connection and keeps the login out of the answer", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => String(url).endsWith(".m3u8")
    ? new Response(null, { status: 302, headers: { location: "http://10.1.2.3/live/tok.m3u8" } })
    : new Response("", { status: 200 }));
  const res = await worker.fetch(new Request("https://vitro.example/api/check", {
    method: "POST", headers: { origin: "https://vitro.example" },
    body: JSON.stringify({ ...acc, kind: "live", id: "7", ext: "m3u8", secure: "https://other.example" }),
  }), {});
  assert.deepEqual(await res.json(), { m3u8: { hops: "http>http-ip", kind: "ip" }, ts: { hops: "http", status: 200, cors: false, kind: "empty" } });
});
