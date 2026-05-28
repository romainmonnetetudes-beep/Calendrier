const CACHE_NAME = "calendrier-v1";
const ASSETS = ["/", "/index.html"];

// Installation : met en cache les fichiers
self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
});

// Fetch : répond depuis le cache si dispo
self.addEventListener("fetch", e => {
  e.respondWith(
    caches.match(e.request).then(res => res || fetch(e.request))
  );
});

// Notifications push
self.addEventListener("push", e => {
  const data = e.data?.json() || { title: "Rappel", body: "" };
  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/favicon.ico"
    })
  );
});