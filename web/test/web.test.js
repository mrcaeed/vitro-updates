import test from "node:test";
import assert from "node:assert/strict";
import worker, { target } from "../src/worker.js";
import { parseAccount, playUrl, safariPlays, secureBase, vlcUrl } from "../public/account.js";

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
  assert.match((await get("/app.js")).headers.get("content-type"), /javascript/);
  assert.equal((await get("/x/../../secret")).status, 404);
  assert.deepEqual(asked.map((u) => u.split("/").pop()), ["index.html", "app.js"]);
});
