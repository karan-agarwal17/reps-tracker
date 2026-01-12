// Minimal service worker for PWA installability
// This service worker does not implement offline caching yet

self.addEventListener('install', (event) => {
  // Skip waiting to activate immediately
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Claim all clients immediately
  event.waitUntil(self.clients.claim());
});

// Minimal fetch handler - passes through all requests to network
self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request));
});
