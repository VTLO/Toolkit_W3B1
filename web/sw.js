/* Offline cache for the app shell (network-first for API calls, cache-first for local files). */
const CACHE = "vtlo-w3b1-v5";
const FILES = ["./", "index.html", "manifest.webmanifest", "css/app.css", "css/vt323.ttf", "icons/icon-192.png",
  "js/data/osint.js", "js/data/mod.js", "js/data/dorks.js", "js/data/lab.js", "js/core.js", "js/warn.js", "js/fx.js",
  "js/mod-web.js", "js/mod-osint.js", "js/mod-lab.js", "js/mod-shodan.js", "js/mod-gen.js", "js/mod-ext.js", "js/mod-flow.js", "js/app.js"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/bridge/")) return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => {
    const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res;
  })));
});
