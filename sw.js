const C = "horario-ya-v38";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "logo.png", "badge.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const key = u.pathname.endsWith("data.txt") ? new Request(u.origin + u.pathname) : e.request;
  // Red primero; si la red tarda más de 4 s (mala cobertura) se abre con lo guardado y se actualiza por detrás.
  const net = fetch(e.request).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(key, cp)); } return r; });
  const cached = () => caches.match(key).then(r => r || (e.request.mode === "navigate" ? caches.match("index.html").then(x => x || caches.match("./")) : null));
  e.respondWith(new Promise(res => {
    let done = false; const fin = r => { if (!done && r) { done = true; res(r); } };
    const t = setTimeout(() => cached().then(fin), 4000);
    net.then(r => { clearTimeout(t); fin(r); }).catch(() => { clearTimeout(t); cached().then(r => r ? fin(r) : fin(new Response("Sin conexión", { status: 503 }))); });
    e.waitUntil(net.catch(() => {}));
  }));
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
