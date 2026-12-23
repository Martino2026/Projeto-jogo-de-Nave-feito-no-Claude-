/* Cache-first: depois da primeira visita o jogo abre sem internet.
   Ao alterar qualquer arquivo, aumente a versao. */
const VERSION = 'vanguarda-v1';
const FILES = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  './src/main.js', './src/config.js', './src/math.js', './src/input.js', './src/player.js',
  './src/weapons.js', './src/drone.js', './src/enemies.js', './src/level.js', './src/boss.js',
  './src/game.js', './src/render.js', './src/audio.js', './src/storage.js', './src/viewport.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vanguarda-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
