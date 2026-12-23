/* Makes the app open offline, and sends reminders where the phone allows it.
   When you change any file, bump V so everyone gets the new version. */
const V = 'mntl-daily-5';
const FILES = ['./', 'index.html', 'app.css', 'native.js', 'content.js', 'dot3d.js', 'dot.js', 'play.js', 'ai.js', 'pet.js', 'app.js', 'anton.woff2', 'inter-400.woff2', 'inter-600.woff2', 'inter-700.woff2', 'icon-192.png', 'badge.png', 'manifest.webmanifest'];

self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mntl-daily') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));

/* Saved copy straight away, fresh copy quietly for next time. */
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? 'index.html' : e.request;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => { })); return hit; } return net;
  }));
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
