/* sw.js — Bizzing Trivia offline, after Bizzing Bee's. Pages: network first. The app's own files: cache first, under the
   release's stamp. Questions and recordings: cache first in their own cache, named for the bank, so a new release of the
   app does not throw away what a family saved. The cache is a convenience: whatever fails in it, the network answers. */
'use strict';
var V = new URL(self.location.href).searchParams.get('v') || 'dev', CORE = 'bt-core-' + V;
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return /^bt-core-/.test(k) && k !== CORE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }).then(warm)); });
/* the first visit ran without a worker: fetch the shell once more so the next one can open offline */
function warm() { return caches.open(CORE).then(function (c) { return fetch('./').then(function (r) { if (!r.ok) return; return r.clone().text().then(function (t) { var l = ['fonts/hanken-var.woff2', 'icons/brainiac.webp', 'faces/brainiac.webp']; t.replace(/(?:src|href)="([^":]+\.(?:js|css|png|json)[^"]*)"/g, function (m, u) { l.push(u); }); return c.put('./', r).then(function () { return Promise.all(l.map(function (u) { return c.add(u).catch(function () {}); })); }); }); }); }).catch(function () {}); }
function look(req) { return caches.match(req).catch(function () {}); }
function keep(name, req, res) { if (res && res.status === 200 && res.type === 'basic') { var copy = res.clone(); caches.open(name).then(function (c) { return c.put(req, copy); }).catch(function () {}); } return res; }
/* an iPhone's player asks for two bytes first, and plays nothing if the whole clip comes back */
function piece(req, res) { var m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''); if (!m || !(m[1] + m[2]) || !res || res.status !== 200) return res;
  return res.arrayBuffer().then(function (b) { var n = b.byteLength, a = m[1] ? +m[1] : Math.max(0, n - m[2]), z = m[1] && m[2] ? Math.min(n - 1, +m[2]) : n - 1; if (a > z) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + n } });
    return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': 'bytes ' + a + '-' + z + '/' + n, 'Content-Length': String(z - a + 1), 'Accept-Ranges': 'bytes' } }); }); }
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url); if (req.method !== 'GET' || url.origin !== self.location.origin || /\/sw\.js$/.test(url.pathname)) return;
  if (req.mode === 'navigate') { var priv = /privacy\.html$/.test(url.pathname) ? 'privacy.html' : './'; e.respondWith(fetch(req).then(function (r) { return keep(CORE, priv, r); }, function () { return look(priv).then(function (h) { return h || Response.error(); }); })); return; }
  if (/\.mp3$/.test(url.pathname)) { e.respondWith(look(url.href).then(function (h) { return h || fetch(url.href).then(function (r) { return keep('bt-voice', url.href, r); }); }).then(function (r) { return piece(req, r); })); return; }
  var bank = /\/bank\/(?!index)/.test(url.pathname), name = bank ? 'bt-bank-' + url.searchParams.get('v') : /\/pics\//.test(url.pathname) ? 'bt-pics' : CORE;
  e.respondWith(look(req).then(function (h) { return h || fetch(req).then(function (r) { return keep(name, req, r); }); }));
});
