/*
 * Starhela Agencies — Service Worker
 * Precaches every page + static asset so the site (not just the homepage)
 * keeps working offline / on flaky connections, and updates itself
 * automatically whenever a new version is deployed.
 */

const CACHE_VERSION = "v13";
const PRECACHE = `starhela-precache-${CACHE_VERSION}`;
const RUNTIME = `starhela-runtime-${CACHE_VERSION}`;

// Every same-origin page and asset in the site. Using the clean URLs
// (no .html) here because those are the URLs the browser actually
// requests in production (Vercel/.htaccess rewrite clean URLs to the
// matching .html file server-side).
const PRECACHE_URLS = [
  "/",
  "/services",
  "/services/technologies",
  "/services/technical-support",
  "/services/creative",
  "/services/marketing",
  "/services/online-visibility",
  "/services/digital-opportunities",
  "/portfolio",
  "/about",
  "/join",
  "/partners",
  "/contact",
  "/privacy",
  "/terms",
  "/manifest.json",

  // Stylesheets
  "/css/starhela.css",
  "/css/agency.css",
  "/css/heroes.css",
  "/css/shared.css",
  "/css/home.css",

  // Scripts
  "/js/starhela.js",
  "/js/shared.js",
  "/js/home.js",
  "/js/contact.js",
  "/js/join.js",

  // Brand files and fonts used on every page
  "/assets/logo-320.webp",
  "/assets/logo-480.webp",
  "/assets/favicon-32.png",
  "/fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  "/fonts/inter-latin-wght-normal.woff2",
  "/fonts/sora-latin-wght-normal.woff2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PRECACHE).then((cache) => {
      // Cache each URL individually so one failed request (e.g. a page
      // that's briefly unreachable during a deploy) can't abort caching
      // of everything else, the way cache.addAll() would.
      return Promise.all(
        PRECACHE_URLS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn("[sw] failed to precache", url, err);
          }),
        ),
      );
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== PRECACHE && key !== RUNTIME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only handle GET requests — POSTs (forms, APIs) always go to the network.
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Page navigations: try the network first so users always get the latest
  // content when online, and fall back to the cached page (then the
  // cached homepage as a last resort) when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(PRECACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(
          async () =>
            (await caches.match(request)) ||
            (await caches.match("/")) ||
            Response.error(),
        ),
    );
    return;
  }

  // Photos and fonts never change without a new file name or a deliberate
  // re-export, so serve them instantly from the cache and refresh quietly in
  // the background (stale-while-revalidate). Repeat visits show images with no
  // wait, even on slow mobile data.
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/fonts/"))
  ) {
    event.respondWith(
      caches.open(RUNTIME).then(async (cache) => {
        const cached = await cache.match(request);
        const refresh = fetch(request)
          .then((response) => {
            if (response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => cached);
        return cached || refresh;
      }),
    );
    return;
  }

  // Same-origin static assets (CSS, JS): network-first so a deploy
  // is picked up on the very first visit (cache-first served stale CSS once,
  // which made new layout changes such as the logo look wrong until a
  // refresh). Falls back to the cache when offline or the network fails.
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(PRECACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  // Cross-origin assets (Unsplash sample images, CDN libraries): try the
  // network, fall back to a runtime cache when offline.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(RUNTIME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request)),
  );
});
