// Scamr's share-target service worker. It does exactly one thing: when the
// system share sheet opens /share?title=…&text=…&url=…, it answers on the
// device with a redirect to /#text=…, so the shared message never reaches the
// server (a URL fragment is never sent). It caches nothing and makes no
// network requests of its own; every other request goes to the network as normal.
'use strict';

var SCAMR_MAX_INPUT = 20000;

/** Map a /share URL to the in-app hand-off URL. Pure, and unit-tested. */
function shareRedirect(href) {
  var url = new URL(href);
  var parts = [];
  ['title', 'text', 'url'].forEach(function (key) {
    var v = (url.searchParams.get(key) || '').trim();
    if (v && parts.indexOf(v) === -1 && !parts.some(function (p) { return p.indexOf(v) !== -1; })) parts.push(v);
  });
  var text = parts.join('\n').slice(0, SCAMR_MAX_INPUT);
  return new URL(text ? '/#text=' + encodeURIComponent(text) : '/', url.origin).href;
}

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.mode !== 'navigate') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname !== '/share') return;
  event.respondWith(Response.redirect(shareRedirect(req.url), 303));
});
