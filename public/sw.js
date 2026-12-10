const CACHE_NAME = "lumina-ai-shell-v1";
const ASSETS = [
  "/",
  "/index.html",
  "/favicon.svg",
  "/styles/app.css",
  "/js/app.js",
  "/js/chat.js",
  "/js/music.js",
  "/js/games.js",
  "/js/markdown.js",
  "/manifest.webmanifest"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/api/")) return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
