/* IPO Atlas app: offline support. Shell = cache first; data = network first, saved copy when offline. */
const V = "atlas-app-v5";
const DC = "atlas-data"; // kept across app updates, so offline data survives a new version
const SHELL = ["/app/", "/app/index.html", "/app/app.css", "/app/app.js", "/app/manifest.webmanifest", "/app/icons/icon-192.png"];
const DATA = ["/data.json", "/financials.json", "/lead-managers.json", "/updates.json", "/symbols.json"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("atlas-") && k !== V && k !== DC).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (DATA.includes(u.pathname)) {
    const saved = () => caches.open(DC).then((c) => c.match(u.pathname));
    e.respondWith(fetch(e.request, { cache: "no-store" }).then((r) => {
      if (!r.ok) return saved().then((h) => h || r); // never save an error page over good data
      const c = r.clone(); e.waitUntil(caches.open(DC).then((ca) => ca.put(u.pathname, c))); return r;
    }).catch(() => saved().then((h) => h || Response.error())));
    return;
  }
  if (u.pathname.startsWith("/app/")) {
    e.respondWith(caches.open(V).then((ca) => ca.match(e.request, { ignoreSearch: true }).then((hit) => {
      const net = fetch(e.request).then((r) => { if (r.ok) ca.put(e.request, r.clone()); return r; }).catch(() => hit || Response.error());
      if (hit) e.waitUntil(net);
      return hit || net;
    })));
  }
});
