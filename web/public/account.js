// Turns what people paste into an account, and an account into play addresses.

/** Accepts host, host:port, full address, or a whole get.php link. */
export function parseAccount(server, username = "", password = "") {
  let text = server.trim();
  if (!text) return null;
  if (!/^https?:\/\//i.test(text)) text = "http://" + text;
  let url;
  try { url = new URL(text); } catch { return null; }
  const user = username.trim() || url.searchParams.get("username") || "";
  const pass = password.trim() || url.searchParams.get("password") || "";
  return user && pass ? { server: url.origin, username: user, password: pass } : null;
}

/** The server's https address, if it announces one. */
export function secureBase(account, info = {}) {
  const url = new URL(account.server);
  if (url.protocol === "https:") return url.origin;
  const port = Number(info.https_port);
  if (!port) return null;
  return port === 443 ? `https://${url.hostname}` : `https://${url.hostname}:${port}`;
}

export function playUrl(base, account, kind, id, ext) {
  const [u, p] = [account.username, account.password].map(encodeURIComponent);
  return `${base}/${kind}/${u}/${p}/${id}.${ext}`;
}

/** Formats Safari on iPhone can open by itself. */
export const safariPlays = (ext) => ["m3u8", "mp4", "m4v", "mov"].includes(String(ext).toLowerCase());

export const vlcUrl = (url) => "vlc-x-callback://x-callback-url/stream?url=" + encodeURIComponent(url);

/** VLC's older scheme. Browsers break "vlc://http://", and VLC assumes http without it. */
export const vlcPlainUrl = (url) => "vlc://" + url.replace(/^http:\/\//, "");
