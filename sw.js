/* Makes the app open offline, and sends reminders where the phone allows it.
   When you change any file, bump V so everyone gets the new version. */
const V = 'mntl-daily-8', FIT = 'mntl-fit-1';
const FILES = ['index.html', 'app.css', 'native.js', 'content.js', 'dot3d.js', 'dot.js', 'play.js', 'ai.js', 'pet.js', 'world.js', 'app.js', 'fit-thumbs.webp', 'fit-edges.bin', 'anton.woff2', 'inter-400.woff2', 'inter-600.woff2', 'inter-700.woff2', 'icon-192.png', 'badge.png', 'manifest.webmanifest'];

/* A new version arrives as one complete set, or not at all. */
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.all(FILES.map(async f => { const r = await fetch(f + '?v=' + V, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(f, r); }))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => (x.startsWith('mntl-daily') && x !== V) || (x.startsWith('mntl-fit') && x !== FIT)).map(x => caches.delete(x)))).then(() => self.clients.claim())));

/* The saved copy, straight away. Clothes are saved the first time they're worn and kept between versions. */
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const name = u.pathname.split('/').pop() || 'index.html', wear = /^fit-.*\.webp$/.test(name) && name !== 'fit-thumbs.webp';
  e.respondWith(caches.open(wear ? FIT : V).then(async c => { const hit = await c.match(e.request.mode === 'navigate' ? 'index.html' : name); if (hit) return hit; const r = await fetch(e.request); if (r.ok && wear) c.put(name, r.clone()); return r; }));
});

const kv = (fn, mode) => new Promise((ok, no) => {
  const q = indexedDB.open('mntl-daily', 1);
  q.onupgradeneeded = () => { q.result.createObjectStore('photos'); q.result.createObjectStore('kv'); };
  q.onerror = () => no(q.error);
  q.onsuccess = () => { const t = q.result.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => { q.result.close(); ok(r && r.result); }; t.onerror = () => no(t.error); };
});

/* One nudge per slot per day, within four hours of the time they chose, and none if they've already been in. */
async function check() {
  const r = await kv(s => s.get('rem'), 'readonly'); if (!r || Notification.permission !== 'granted') return;
  const now = new Date(), sent = (await kv(s => s.get('sent'), 'readonly')) || {}, day = now.toDateString();
  for (const k of ['am', 'pm']) {
    if (!r[k + 'On']) continue; const [h, m] = r[k].split(':').map(Number), at = new Date(now); at.setHours(h, m, 0, 0);
    if (now < at || now - at > 4 * 36e5 || sent[k] === day) continue;
    const last = k === 'am' ? r.active : r.wrote; if (last && new Date(last).toDateString() === day) continue;
    sent[k] = day; await kv(s => s.put(sent, 'sent'), 'readwrite');
    const L = r[k + '_'], body = L[Math.floor(now / 864e5) % L.length];
    await self.registration.showNotification('MNTL. Daily', { body, icon: 'icon-192.png', badge: 'badge.png', tag: 'mntl-' + k, data: { go: k === 'am' ? 'move' : 'reflect' } });
    if (navigator.setAppBadge) navigator.setAppBadge().catch(() => { });
  }
}
self.addEventListener('periodicsync', e => { if (e.tag === 'mntl-remind') e.waitUntil(check()); });
self.addEventListener('message', e => { if (e.data === 'check') e.waitUntil(check()); });
self.addEventListener('notificationclick', e => {
  e.notification.close(); const go = e.notification.data && e.notification.data.go;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(w => w.length ? w[0].focus() : self.clients.openWindow('./' + (go ? '?go=' + go : ''))));
});
