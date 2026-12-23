/* IPO Atlas app: offline support. Shell = cache first; data = network first, cached copy when offline. */
const V = "atlas-app-v2";
const SHELL = ["/app/", "/app/index.html", "/app/app.css", "/app/app.js", "/app/manifest.webmanifest", "/app/icons/icon-192.png"];
const DATA = ["/data.json", "/financials.json", "/lead-managers.json", "/updates.json"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (DATA.includes(u.pathname)) {
    e.respondWith(fetch(e.request, { cache: "no-store" }).then((r) => { const c = r.clone(); caches.open(V).then((ca) => ca.put(u.pathname, c)); return r; })
      .catch(() => caches.match(u.pathname)));
    return;
  }
  if (u.pathname.startsWith("/app/")) {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const net = fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(V).then((ca) => ca.put(e.request, c)); } return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});
