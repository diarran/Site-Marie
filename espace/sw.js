/* Service worker de « Mon espace » : reçoit les notifications. */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { titre: "Mon espace", corps: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titre || "Mon espace", {
    body: d.corps || "",
    tag: d.tag,
    icon: "/espace/icone-192.png",
    badge: "/espace/icone-192.png",
    data: { url: d.url || "/espace/" }
  }));
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "/espace/";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (liste) {
    for (var i = 0; i < liste.length; i++) {
      if (liste[i].url.indexOf("/espace/") >= 0 && "focus" in liste[i]) { liste[i].navigate(url); return liste[i].focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
