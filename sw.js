/* SIGMA — service worker.
   Aset statis: cache dulu + segarkan di latar. Navigasi: jaringan dulu, cadangan cache saat offline.
   Permintaan ke Google Apps Script (API) TIDAK PERNAH di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'sigma-v1.2.0';
var ASET = ['./', './index.html', './manifest.json', './css/style.css?v=1.2.0', './js/config.js?v=1.2.0', './js/ikon.js?v=1.2.0', './js/inti.js?v=1.2.0', './js/ui.js?v=1.2.0',
  './js/ekspor.js?v=1.2.0', './js/hal-masuk.js?v=1.2.0', './js/hal-beranda.js?v=1.2.0', './js/hal-data.js?v=1.2.0', './js/hal-ajar.js?v=1.2.0', './js/hal-dokumen.js?v=1.2.0',
  './js/hal-laporan.js?v=1.2.0', './js/hal-pengaturan.js?v=1.2.0', './js/app.js?v=1.2.0', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon.svg', './icons/rm-digital-studio.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI && x.indexOf('sigma-') === 0; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (/script\.google(usercontent)?\.com$/.test(url.hostname) || url.hostname === 'accounts.google.com') return;      // API & login: selalu jaringan
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put('./index.html', salin); }); return r; })
      .catch(function () { return caches.match('./index.html'); }));
    return;
  }
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(function (hit) {
      var segar = fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, salin); }); } return r; }).catch(function () { return hit; });
      return hit || segar;
    }));
  }
});
