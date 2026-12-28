// Garde les gros fichiers du jeu dans le téléphone. Leur nom contient leur empreinte : une nouvelle version = de nouveaux noms.
const CACHE = "arena-chaos";
const KEEP = /*garder*/["Build/e1d88888b1.data.bin", "Build/4ebee5aea5.wasm.bin", "Build/1d31256919.framework.js", "Build/245f54fddc.loader.js"]/**/;

// À l'installation : la page et les petits fichiers, pour pouvoir démarrer même sans réseau.
self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(["./", "icon.png", "manifest.webmanifest", ...KEEP.filter(name => name.endsWith(".js"))]);
  await self.skipWaiting();
})()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  const names = KEEP.map(name => new URL(name, self.location).href);
  for (const request of await cache.keys()) if (request.url.includes("/Build/") && !names.includes(request.url)) await cache.delete(request);
  await self.clients.claim();
})()));

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (request.url.includes("/Build/")) {
      const kept = await cache.match(request.url);
      if (kept) return kept;
      const answer = await fetch(request);
      if (answer.ok) event.waitUntil(cache.put(request.url, answer.clone()).catch(() => {}));
      return answer;
    }
    // La page elle-même : toujours la plus récente, sinon celle gardée (sans réseau).
    try {
      const answer = await fetch(request, { cache: "no-cache" });
      if (answer.ok) event.waitUntil(cache.put(request.url, answer.clone()).catch(() => {}));
      return answer;
    } catch (error) {
      const kept = await cache.match(request.url);
      if (kept) return kept;
      throw error;
    }
  })());
});
