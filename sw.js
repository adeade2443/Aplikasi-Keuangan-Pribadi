/**
 * Service Worker - Aplikasi Keuangan Pribadi
 * Menyimpan (cache) tampilan aplikasi di perangkat agar bisa dibuka
 * TANPA INTERNET SAMA SEKALI. Data tetap dikirim ke server (Code.gs)
 * lewat fetch() saat koneksi tersedia — lihat callServer() di index.html.
 */
const CACHE_NAME = 'keuangan-pribadi-v1';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_SHELL);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; })
            .map(function (k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

// Strategi: cache-first untuk file aplikasi (app shell),
// tapi TIDAK meng-cache panggilan API ke Apps Script (harus selalu fresh / online).
self.addEventListener('fetch', function (event) {
  const url = event.request.url;
  if (url.indexOf('script.google.com') !== -1 || url.indexOf('googleusercontent.com') !== -1) {
    return; // biarkan request API langsung ke jaringan, tidak di-cache
  }
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) return cached;
      return fetch(event.request).then(function (response) {
        if (event.request.method === 'GET' && response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, clone); });
        }
        return response;
      }).catch(function () {
        if (event.request.mode === 'navigate') return caches.match('./index.html');
      });
    })
  );
});
