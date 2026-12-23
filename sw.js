/* Forza Paint Archive — service worker.

   Chrome will not offer "Install" without a registered service worker that has
   a fetch handler, which is why a single HTML file can only ever be saved as a
   page. This provides that, and while it is here it may as well make the app
   work offline: the archive needs no server beyond these files and two CDN
   scripts.

   Strategy is stale-while-revalidate. The app opens instantly from cache and
   quietly updates in the background, so a redeploy lands on the next launch
   rather than blocking this one. */

const VERSION = "paint-archive-2026-12-23.3";

/* Scene files, maps and the chip library are asked for as name?v=ASSETS, with
   the same stamp as in index.html. A file under a stamp never changes, so one
   kept copy is final: it survives page updates and is not downloaded twice. */
const ASSETS = "2026-12-23.3";
const ASSET_CACHE = "paint-archive-assets";

const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"
];
/* Fetched up front so the app is whole offline: every environment's lighting,
   and the chips. A 3D scene is 2 to 7 MB, so those are kept once looked at. */
const KEEP = ["env-forest.jpg", "env-bunker.jpg", "env-fuji.jpg", "env-golden.jpg",
  "env-overcast.jpg", "env-tokyo.jpg", "env-studio.jpg", "chips.json"].map(f => "./" + f + "?v=" + ASSETS);

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(VERSION)
      /* Individually, so one unreachable CDN cannot fail the whole install. */
      .then(c => Promise.allSettled(SHELL.map(u => c.add(new Request(u, {cache:"reload"})))))
      .then(() => caches.open(ASSET_CACHE))
      .then(c => Promise.allSettled(KEEP.map(u => c.match(u).then(hit => hit || c.add(u)))))
      .then(() => self.skipWaiting())
  );
});

/* This app's old copies go when a new version takes over, and again at each
   launch, since the worker it replaced may still have been writing one. Every
   site on a github.io address shares one store, so other names are left alone. */
const tidy = old => caches.keys().then(keys => Promise.all(
  keys.filter(k => k.startsWith("paint-archive-") && k !== ASSET_CACHE && old(k)).map(k => caches.delete(k))));

self.addEventListener("activate", e => {
  e.waitUntil(
    tidy(k => k !== VERSION)
      .then(() => caches.open(ASSET_CACHE))
      .then(c => c.keys().then(rs => Promise.all(rs.filter(r => !r.url.endsWith("?v=" + ASSETS)).map(r => c.delete(r)))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if(req.method !== "GET") return;
  const url = new URL(req.url);

  /* Only the app's own files and its two CDN scripts are kept. Anything else,
     such as a cloud-sync pull, has to be fresh every time. */
  if(url.origin !== self.location.origin && !SHELL.includes(req.url)) return;

  /* The shell is network-FIRST. Stale-while-revalidate served the previous
     build on the first load after a deploy, which makes a fix look like it did
     not land. Cache is the offline fallback only, and "no-cache" asks the host
     each time: GitHub Pages lets a browser reuse a page for ten minutes. */
  if(req.mode === "navigate" || /\/(index\.html)?$/.test(url.pathname)){
    e.waitUntil(tidy(k => k < VERSION));
    e.respondWith(
      fetch(req, {cache:"no-cache"})
        .then(r => {
          const copy = r.clone();
          caches.open(VERSION).then(c => c.put("./index.html", copy));
          return r;
        })
        .catch(() => caches.match("./index.html").then(r => r || caches.match("./")))
    );
    return;
  }

  if(url.origin === self.location.origin && url.searchParams.has("v")){
    e.respondWith(
      caches.open(ASSET_CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(r => {
        if(r.status === 200) c.put(req, r.clone());
        return r;
      })))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(r => {
        if(r && r.status === 200 && (r.type === "basic" || r.type === "cors")){
          const copy = r.clone();
          caches.open(VERSION).then(c => c.put(req, copy));
        }
        return r;
      }).catch(() => hit);
      return hit || net;
    })
  );
});

/* Lets the page ask for an immediate update rather than waiting a launch. */
self.addEventListener("message", e => {
  if(e.data === "skipWaiting") self.skipWaiting();
});
