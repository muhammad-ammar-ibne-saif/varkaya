const CACHE = "varkaya-admin-v2";
const OFFLINE = "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><title>Offline</title><body style='font-family:system-ui;text-align:center;padding:20vh 1rem'><h1>You are offline</h1><p>Connect to the internet and open the page again.</p>";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

// Orders and customers are never stored on the device. Only the page load itself gets an offline message.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => new Response(OFFLINE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } })));
});

const ICONS = { order: "🛒", payment: "💰", stock: "📦", customer: "👤", finance: "📊", alert: "🔔", social: "💬" };

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data.json();
  } catch {
    data = { message: event.data?.text() };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Varkaya Admin", {
      body: `${ICONS[data.type] || "🔔"} ${data.message || "You have a new notification"}`,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.id || `varkaya-${Date.now()}`,
      data: { url: data.url || "/notifications" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/notifications", self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (windows) => {
      const existing = windows[0];
      if (!existing) return self.clients.openWindow(url.href);
      await existing.focus();
      return existing.navigate(url.href).catch(() => self.clients.openWindow(url.href));
    })
  );
});
