const C = "horario-ya-v31";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "logo.png", "badge.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // Siempre intenta la red primero (datos y app al día); si no hay conexión, usa lo guardado.
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); const key = u.pathname.endsWith("data.txt") ? new Request(u.origin + u.pathname) : e.request; caches.open(C).then(c => c.put(key, cp)); return r; })
    .catch(() => caches.match(u.pathname.endsWith("data.txt") ? new Request(u.origin + u.pathname) : e.request).then(r => r || caches.match("index.html"))));
});

self.addEventListener("push", e => {
  let d = null; try { d = e.data ? e.data.json() : null; } catch (x) { d = null; }
  const title = (d && d.title) || "Horario Ya", body = (d && d.body) || "📅 Horario actualizado: entra para ver los cambios";
  e.waitUntil(self.registration.showNotification(title, { body, icon: "icon-192.png", badge: "badge.png", tag: d ? "solicitud-" + Date.now() : "horario", renotify: true, data: { url: "./" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => { for (const w of ws) { if ("focus" in w) { w.navigate && w.navigate(w.url); return w.focus(); } } return clients.openWindow("./"); }));
});
