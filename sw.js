/* Keeps the page working if the wifi drops. Must sit next to index.html. */
const C = "lexie";
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.add("./")).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(C), page = r.mode === "navigate", key = page ? "./" : r;
    const range = r.headers.get("range");
    if (range) { // iPhones ask for songs in pieces
      const full = await c.match(r.url); if (!full) return fetch(r);
      const b = await full.arrayBuffer(), m = /bytes=(\d+)-(\d*)/.exec(range) || [0, 0, ""], a = +m[1], z = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1;
      return new Response(b.slice(a, z + 1), { status: 206, headers: { "Content-Type": full.headers.get("Content-Type") || "audio/mpeg", "Content-Range": `bytes ${a}-${z}/${b.byteLength}`, "Content-Length": z - a + 1, "Accept-Ranges": "bytes" } });
    }
    const net = fetch(r).then(x => { if (x.status === 200 && !x.redirected) e.waitUntil(c.put(key, x.clone())); return x; });
    const old = await c.match(key);
    if (!old) return net;
    if (!page) { net.catch(() => {}); return old; }
    return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(() => ok(old), 2500))]);
  })());
});
