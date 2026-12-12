const prefix = "tohoku-ryoei-";
const version = "__VERSION__";
const name = prefix + version;
const root = self.registration.scope;
const core = ["index.html", "cover.webp", "favicon.svg", "manifest.json",
  "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(name);
  await cache.addAll(core.map(file => new Request(new URL(file, root), {cache:"reload"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== name) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || !url.href.startsWith(root)) return;
  const file = url.pathname.slice(new URL(root).pathname.length) || "index.html";
  if (!core.includes(file) && !/^media\/[a-f0-9]{32}\.bin$/.test(file)) return;
  event.respondWith((async () => {
    const cache = await caches.open(name);
    const hit = await cache.match(file);
    if (hit) return hit;
    const response = await fetch(event.request);
    if (response.ok) await cache.put(file, response.clone()).catch(() => {});
    return response;
  })());
});
