const CACHE_NAME = "sistema-taller-suite-v3";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

// Notificación PUSH real: llega desde el servidor aunque la app esté cerrada
self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (e) {
    payload = { title: "Recordatorio de turno", body: event.data ? event.data.text() : "" };
  }

  const title = payload.title || "Recordatorio de turno";
  const options = {
    body: payload.body || "Tenés un turno agendado para mañana.",
    icon: payload.icon || "/icon-apex-192.png",
    badge: payload.badge || payload.icon || "/icon-apex-192.png",
    tag: payload.tag || "turno-recordatorio",
    renotify: true,
    data: {
      url: payload.url || "/taller-caja-demo?tab=taller&recordatorio=1",
      trabajoId: payload.trabajoId || null,
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = data.url || "/taller-caja-demo?tab=taller&recordatorio=1";
  const targetPath = new URL(targetUrl, self.location.origin).pathname;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          const clientPath = new URL(client.url).pathname;
          if (clientPath === targetPath && "focus" in client) {
            client.postMessage({
              type: "OPEN_REMINDER_MODAL",
              trabajoId: data.trabajoId,
            });
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
