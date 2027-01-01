/* 沒有網路也打得開：網頁程式先用線上最新的，連不上才用存在平板的 */
const V = 'pb-v10', CORE = ['./', 'index.html', 'app.css', 'app.js', 'store.js', 'draw.js', 'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs', 'manifest.webmanifest', 'icons/icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('pb-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.host === 'api.github.com') return; const own = u.origin === location.origin, font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.host); if (!own && !font) return;
  const keep = r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); e.waitUntil(caches.open(V).then(x => x.put(e.request, c))); } return r; }, old = () => caches.match(e.request, { ignoreSearch: own });
  if (font || u.pathname.includes('/vendor/')) e.respondWith(old().then(r => r || fetch(e.request).then(keep)));
  else e.respondWith(Promise.race([fetch(e.request, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(no, 6000, new Error('slow')))]).then(keep).catch(() => old().then(r => r || fetch(e.request))));
});
