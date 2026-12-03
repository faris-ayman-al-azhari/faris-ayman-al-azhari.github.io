importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');
// Minimal service worker so the browser can offer adding the site to the home screen. No caching.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(clients.claim()); });
self.addEventListener('fetch', function () {});
