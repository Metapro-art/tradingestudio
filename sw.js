/* sw.js — service worker: hace la web instalable y usable sin conexión.
   Estrategia «primero la red»: con conexión siempre llega la última versión publicada;
   sin conexión responde con la copia guardada. Solo se registra por http(s), nunca en file://.
   Si añades un archivo a la web, añádelo también a ARCHIVOS (tests/validar.js lo comprueba). */
'use strict';
var CACHE = 'tradingestudio-v1';
var ARCHIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/gen.js',
  './js/rules.js',
  './js/chart.js',
  './js/patterns/s1-primeras-senales.js',
  './js/patterns/s2-dos-velas.js',
  './js/patterns/s3-secuencias.js',
  './js/patterns/s4-reversiones.js',
  './js/patterns/s5-continuaciones.js',
  './js/patterns/s6-niveles-rupturas.js',
  './js/patterns/s7-velas-top.js',
  './js/patterns/s8-formaciones-top.js',
  './js/patterns/s9-contexto.js',
  './js/patterns/s10-riesgo.js',
  './js/storage.js',
  './js/practice.js',
  './js/app.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARCHIVOS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (claves) {
    return Promise.all(claves.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;   // fuentes de Google: las maneja el navegador
  e.respondWith(
    fetch(req).then(function (resp) {
      if (resp && resp.ok) {
        var copia = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copia); });
      }
      return resp;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (r) {
        return r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined);
      });
    })
  );
});
