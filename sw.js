/* Service worker du site public de Marie Eve Lopez.
   Rend le site installable comme une application et le garde consultable
   hors connexion (dernières pages vues). L'espace privé /espace/ a le sien. */
var VERSION = "me-site-v1";
var ESSENTIEL = [
  "/", "/index.html", "/soins.html", "/a-propos.html", "/contact.html",
  "/assets/style.css", "/assets/langues.js", "/assets/main.js", "/assets/installer.js",
  "/assets/icones/icone-192.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(ESSENTIEL.map(function (u) { return c.add(u).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (cles) {
    return Promise.all(cles.filter(function (k) { return k.indexOf("me-site-") === 0 && k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var url = new URL(r.url);
  if (url.origin !== location.origin || url.pathname.indexOf("/espace/") === 0 || url.pathname === "/sw.js") return;

  // Toujours la version en ligne (le site reste à jour) ; la copie ne sert que hors connexion.
  var page = r.mode === "navigate" || /\.html$|\/$/.test(url.pathname);
  var cle = page ? url.pathname : r;
  e.respondWith(fetch(r).then(function (rep) {
    if (rep.ok && rep.type === "basic") { var copie = rep.clone(); caches.open(VERSION).then(function (c) { c.put(cle, copie); }); }
    return rep;
  }).catch(function () {
    return caches.match(cle).then(function (m) { return m || (page ? caches.match("/index.html") : Response.error()); });
  }));
});
