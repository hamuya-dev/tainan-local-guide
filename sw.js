const CACHE_NAME = "hamuya-tainan-guide-v67";
// Note: images/spots/*.webp are intentionally NOT precached to keep initial load fast.
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./qr.html",
  "./styles.css",
  "./app.js",
  "./manifest.json",
  "./manifest-qr.json",
  "./icons/logo.png",
  "./icons/hamusan-oshi.png",
  "./icons/favicon-64.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./data/spots.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    url.hostname === "script.google.com" ||
    url.hostname === "script.googleusercontent.com" ||
    url.hostname.endsWith(".googleusercontent.com")
  ) {
    return;
  }
  if (event.request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;

  // Network-first for spots.json so new/edited spots appear quickly when online
  if (url.pathname.endsWith("/data/spots.json")) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Stale-while-revalidate for static shell assets
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
