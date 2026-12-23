// Offline-Cache für die App-Dateien (Kartenbilder liegen separat in IndexedDB)
const V = 'turmsturm-v54';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icon-192.png', 'src/netconfig.js', 'src/trystero.bundle.js', 'src/mech.js', 'src/imgmap.js', 'src/imgmap_base.js', 'src/common.js', 'src/colorless.js', 'src/relics.js', 'src/potions.js', 'src/events.js', 'src/boards.js', 'src/mapboard.js', 'src/act2.js', 'src/act3.js', 'src/vanilla_bosses.js', 'src/copies.js', 'img/cube-hp.png', 'img/cube-block.png', 'img/cube-energy.png', 'img/cube-enemy.png', 'img/cube-tens.png', 'src/text.js', 'src/hero_ironclad.js', 'src/engine.js', 'src/run.js', 'src/import.js', 'src/net.js', 'src/hero_common.js', 'src/hero_silent.js', 'src/hero_defect.js', 'src/hero_watcher.js', 'src/hero_hexaghost.js', 'src/hero_guardian.js', 'src/hero_hermit.js', 'src/hero_text.js', 'src/feel.js', 'src/app.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (u.origin !== location.origin) return;
  if (e.request.method !== 'GET') return;
  // immer beim Server nachfragen (GitHub Pages cacht sonst 10 Min.), offline aus dem Cache
  e.respondWith(fetch(new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })).then(r => { const c = r.clone(); caches.open(V).then(cc => cc.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
