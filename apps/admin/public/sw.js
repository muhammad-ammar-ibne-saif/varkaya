const CACHE_NAME = "varkaya-admin-v1";
const STATIC_ASSETS = ["/", "/manifest.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

self.addEventListener("push", (event) => {
  let data = { title: "Varkaya Admin", body: "New notification", type: "alert" };
  try {
    data = event.data.json();
  } catch {
    data.body = event.data?.text() || data.body;
  }

  const typeIcons = {
    order: "🛒",
    payment: "💰",
    stock: "📦",
    customer: "👤",
    finance: "📊",
    alert: "🔔",
    social: "💬",
  };
  const icon = typeIcons[data.type] || "🔔";

  event.waitUntil(
    self.registration.showNotification(data.title || "Varkaya Admin", {
      body: `${icon} ${data.message || data.body}`,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.id || "varkaya-" + Date.now(),
      data: { url: data.url || "/notifications", id: data.id },
      actions: [
        { action: "view", title: "View" },
        { action: "dismiss", title: "Dismiss" },
      ],
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  if (event.action === "dismiss") return;

  const url = event.notification.data?.url || "/notifications";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((c) => c.url.includes(self.registration.scope));
      if (existing) {
        existing.navigate(url);
        return existing.focus();
      }
      return self.clients.openWindow(url);
    })
  );
});
