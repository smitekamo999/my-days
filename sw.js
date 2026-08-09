/**
 * sw.js
 * -----------------------------------------------------------------
 * Minimal service worker: caches the app shell so My Days keeps
 * working offline. Network-first for same-origin files, so a new
 * deploy reaches visitors immediately — the cache is only a fallback
 * for when there's no connection.
 *
 * CSS and JS are inlined directly into index.html/privacy.html (no
 * separate files), so there's nothing for a static-file upload to
 * lose track of — only the two HTML pages and a few icons.
 *
 * Bump CACHE_NAME whenever cached files change, so old caches get
 * cleared out and users get the update.
 * -----------------------------------------------------------------
 */

const CACHE_NAME = "my-days-cache-v4";

const APP_SHELL = [
  "./",
  "./index.html",
  "./privacy.html",
  "./manifest.json",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // Cache each file independently so one missing/failed file
      // (e.g. an icon that didn't get uploaded) can't stop the rest
      // of the app shell from being cached for offline use.
      Promise.all(
        APP_SHELL.map((url) => cache.add(url).catch((err) => console.warn("Skipping cache for", url, err)))
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const resClone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(
      (cached) =>
        cached ||
        fetch(req).then((res) => {
          const resClone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
          return res;
        })
    )
  );
});
