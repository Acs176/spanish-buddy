// Pulled into the generated service worker (vite.config.js importScripts). server.py sends { title, body, tag }: tag "word"
// when new words arrive, "reminder" for her daily reminder, so one doesn't replace the other.
self.addEventListener("push", e => {
  const { title, body, tag } = e.data?.json() ?? {};
  e.waitUntil(self.registration.showNotification(title || "Adrián", { body, icon: "icon-192.png", tag: tag || "word" }));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window" }).then(ws => ws[0]?.focus() ?? clients.openWindow(self.registration.scope)));
});
