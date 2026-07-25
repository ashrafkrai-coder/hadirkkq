const CACHE_NAME = 'hadirkkq-v1.2';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json'
];

// ── INSTALL: cache core assets ──
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// ── ACTIVATE: clear old caches ──
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// ── FETCH: cache-first, fallback to network ──
self.addEventListener('fetch', event => {
  // Skip cross-origin requests (Google Fonts, GSheet API)
  if (!event.request.url.startsWith(self.location.origin)) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (!response || response.status !== 200 || response.type !== 'basic') return response;
        const cloned = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, cloned));
        return response;
      });
    }).catch(() => caches.match('/index.html'))
  );
});

// ── BACKGROUND SYNC: queue GSheet syncs when offline ──
self.addEventListener('sync', event => {
  if (event.tag === 'sync-attendance') {
    event.waitUntil(syncQueuedAttendance());
  }
});

async function syncQueuedAttendance() {
  // Retrieve queued syncs from IndexedDB if implemented
  // Placeholder for background sync logic
  console.log('[SW] Background sync: attendance');
}

// ── PUSH NOTIFICATIONS (future) ──
self.addEventListener('push', event => {
  const data = event.data ? event.data.json() : {};
  self.registration.showNotification(data.title || 'HadirKkq', {
    body: data.body || 'Ada rekod kehadiran baru',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [100, 50, 100],
    data: { url: data.url || '/' }
  });
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data.url));
});
