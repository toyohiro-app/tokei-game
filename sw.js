// 電波がなくても遊べるように、ゲームのファイルを端末に保存する。
// ゲームを直して公開しなおすときは、下の番号を1つ上げる（上げないと古い版のまま動く）。
const CACHE = 'tokei-game-v7';
const FILES = ['./', 'index.html', 'style.css', 'art.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'img/guide-open.png', 'img/guide-happy.png', 'img/face-usagi.png', 'img/face-hiyoko.png',
  ...['usagi', 'neko', 'inu', 'kuma', 'panda', 'kitsune', 'hiyoko', 'pengin', 'kaeru', 'buta', 'koala', 'hitsuji'].flatMap(a => [`img/sticker-${a}1.png`, `img/sticker-${a}2.png`]),
  ...['wake', 'morning', 'go', 'snack', 'dinner', 'bath', 'sleep'].map(e => `img/scene-usagi-${e}.jpg`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tokei-game-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
