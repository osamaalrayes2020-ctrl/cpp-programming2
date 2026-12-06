const CACHE = "cpp-p2-v53";
const AC = "cpp-audio";
const ASSETS = ["./", "./index.html", "./part2.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./icon-512-maskable.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("cpp-p2-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
async function serveAudio(req) {
  const c = await caches.open(AC);
  let r = await c.match(req.url);
  if (!r) {
    try {
      const f = await fetch(req.url);
      if (f.ok && f.status === 200) { await c.put(req.url, f.clone()); r = f; } else return f;
    } catch (err) { return Response.error(); }
  }
  const rg = req.headers.get("range");
  if (!rg) return r;
  const buf = await r.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(rg);
  const s = m && m[1] ? +m[1] : 0;
  let e = m && m[2] ? +m[2] : buf.byteLength - 1;
  e = Math.min(e, buf.byteLength - 1);
  return new Response(buf.slice(s, e + 1), { status: 206, headers: { "Content-Type": "audio/ogg", "Content-Range": "bytes " + s + "-" + e + "/" + buf.byteLength, "Content-Length": String(e - s + 1), "Accept-Ranges": "bytes" } });
}
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin === location.origin && /\/a\/[^/]+\.opus$/.test(u.pathname)) { e.respondWith(serveAudio(req)); return; }
  if (u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) return hit;
    const r = await net;
    return r || (await c.match("./index.html"));
  }));
});
