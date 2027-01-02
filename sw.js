// Hide & Seek Rooms — bump with GAME_VERSION in js/config.js
const CACHE = 'hide-seek-rooms-1.2.000';

const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/config.js',
  './js/save.js',
  './js/tracks.js',
  './js/clips.js',
  './js/music.js',
  './js/sfx.js',
  './js/audio.js',
  './js/layout.js',
  './js/art.js',
  './js/particles.js',
  './js/toys.js',
  './js/pieces.js',
  './js/game.js',
  './js/draw.js',
  './js/main.js',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './apple-touch-icon.png',
  './art/cover.jpg',
  './assets/sfx/click-1.mp3',
  './assets/sfx/click-2.mp3',
  './assets/sfx/curtain-1.mp3',
  './assets/sfx/curtain-2.mp3',
  './assets/sfx/find-1.mp3',
  './assets/sfx/find-2.mp3',
  './assets/sfx/find-3.mp3',
  './assets/sfx/find-4.mp3',
  './assets/sfx/hint-1.mp3',
  './assets/sfx/hint-2.mp3',
  './assets/sfx/hint-3.mp3',
  './assets/sfx/miss-1.mp3',
  './assets/sfx/miss-2.mp3',
  './assets/sfx/miss-3.mp3',
  './assets/sfx/miss-4.mp3',
  './assets/sfx/miss-5.mp3',
  './assets/sfx/win-1.mp3',
  './assets/sfx/win-2.mp3',
  './art/game/room-bedroom.jpg',
  './art/game/bedroom-bed.webp',
  './art/game/bedroom-nightstand.webp',
  './art/game/bedroom-wardrobe.webp',
  './art/game/bedroom-toybox.webp',
  './art/game/bedroom-pillows.webp',
  './art/game/bedroom-beanbag.webp',
  './art/game/room-kitchen.jpg',
  './art/game/kitchen-fridge.webp',
  './art/game/kitchen-oven.webp',
  './art/game/kitchen-table.webp',
  './art/game/kitchen-cabinet.webp',
  './art/game/kitchen-basket.webp',
  './art/game/kitchen-chair.webp',
  './art/game/room-living.jpg',
  './art/game/living-sofa.webp',
  './art/game/living-armchair.webp',
  './art/game/living-bookshelf.webp',
  './art/game/living-plant.webp',
  './art/game/living-tv.webp',
  './art/game/living-ottoman.webp',
  './art/game/room-playground.jpg',
  './art/game/playground-slide.webp',
  './art/game/playground-tree.webp',
  './art/game/playground-sandbox.webp',
  './art/game/playground-bench.webp',
  './art/game/playground-playhouse.webp',
  './art/game/playground-tires.webp',
  './art/game/room-bathroom.jpg',
  './art/game/bathroom-tub.webp',
  './art/game/bathroom-sink.webp',
  './art/game/bathroom-hamper.webp',
  './art/game/bathroom-towels.webp',
  './art/game/bathroom-stool.webp',
  './art/game/bathroom-shelf.webp',
  './art/game/room-garden.jpg',
  './art/game/garden-bush.webp',
  './art/game/garden-wheelbarrow.webp',
  './art/game/garden-pots.webp',
  './art/game/garden-wateringcan.webp',
  './art/game/garden-pumpkins.webp',
  './art/game/garden-birdhouse.webp',
  './art/game/toy-star.webp',
  './art/game/toy-ball.webp',
  './art/game/toy-teddy.webp',
  './art/game/toy-duck.webp',
  './art/game/toy-cookie.webp',
  './art/game/toy-car.webp',
  './art/game/toy-balloon.webp',
  './art/game/toy-book.webp',
  './art/game/toy-apple.webp',
  './art/game/toy-bone.webp',
  './art/game/toy-fish.webp',
  './art/game/toy-sock.webp',
  './art/game/mascot.webp',
  './art/game/logo.webp',
];

function precacheAll(cache) {
  return Promise.allSettled(
    ASSETS.map(url =>
      cache.add(url).catch(err => console.warn('[sw] precache failed', url, err))
    )
  );
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(precacheAll).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && /^hide-seek-rooms-\d/.test(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING' || (e.data && e.data.type === 'SKIP_WAITING')) {
    self.skipWaiting();
  }
});

function sameOrigin(url) {
  try { return new URL(url).origin === self.location.origin; }
  catch { return false; }
}

function networkFirst(request) {
  return fetch(request, { cache: 'no-store' }).then(res => {
    if (res.ok && sameOrigin(request.url)) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(request, copy));
    }
    return res;
  }).catch(() => caches.match(request).then(hit => hit || Response.error()));
}

function cacheFirst(request) {
  return caches.match(request).then(hit => hit ||
    fetch(request).then(res => {
      if (res.ok && sameOrigin(request.url)) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(request, copy));
      }
      return res;
    }));
}

function isShell(url) {
  const path = new URL(url).pathname;
  return path.endsWith('.html') || path.endsWith('/') ||
    path.includes('/css/') || path.includes('/js/') ||
    path.endsWith('manifest.webmanifest') || path.endsWith('/sw.js');
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (!sameOrigin(e.request.url)) return;
  // Songs are not kept here: the page stores them in its own cache (js/music.js),
  // which an update leaves alone.
  if (new URL(e.request.url).pathname.includes('/assets/music/')) return;
  if (e.request.mode === 'navigate' || isShell(e.request.url)) {
    e.respondWith(networkFirst(e.request));
    return;
  }
  e.respondWith(cacheFirst(e.request));
});
