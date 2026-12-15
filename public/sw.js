// Service worker do Reset: só avisos (push) e clique na notificação.
// Não guarda páginas nem arquivos em cache, para o app não ficar velho no celular.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Reset";
  const url = data.url || "/";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icon.svg",
      badge: "/icon.svg",
      vibrate: [200, 100, 200],
      requireInteraction: true,
      renotify: true,
      tag: data.tag || "general",
      data: { ...data, url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      const existing = windowClients.find((c) => c.url.includes(url));
      if (existing) {
        existing.focus();
        return existing.navigate ? existing.navigate(url) : null;
      }
      if (windowClients.length > 0) {
        windowClients[0].focus();
        return windowClients[0].navigate ? windowClients[0].navigate(url) : null;
      }
      return self.clients.openWindow(url);
    }),
  );
});
