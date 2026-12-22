// 試し版（test/）の控え。電波がないときも開けるようにする。範囲は test/ だけ（本番には関わらない）
// アプリは控えから先に出し、裏で新しい版を確かめる。違えば画面に知らせ、押されたときだけ切り替える。
const NOW = 'golf-test-now-v1', NEXT = 'golf-test-next-v1', FONT = 'golf-test-font-v1';
const PAGE = new URL('./index.html', self.location).href;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil((async () => { const c = await caches.open(NOW); if (!(await c.match(PAGE))) { const r = await fetch(PAGE, { cache: 'no-store' }); if (r.ok) await c.put(PAGE, r); } })()); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
async function same(a, b) { const [x, y] = await Promise.all([a.clone().text(), b.clone().text()]); return x === y; }
async function check() {
  try {
    const r = await fetch(PAGE, { cache: 'no-store' }); if (!r.ok) return;
    const t = await r.clone().text(); if (!t.includes("const KEY = 'golf3test'") || !t.trimEnd().endsWith('</html>')) return;   // 途中で切れた物・別の物は控えにしない
    const c = await caches.open(NOW), old = await c.match(PAGE);
    if (!old) { await c.put(PAGE, r); return; }
    if (await same(old, r)) { await caches.delete(NEXT); return; }
    await (await caches.open(NEXT)).put(PAGE, r);
    (await self.clients.matchAll({ type: 'window' })).forEach(w => w.postMessage({ type: 'new-version' }));
  } catch (e) {}
}
async function useNew() { const r = await (await caches.open(NEXT)).match(PAGE); if (r) { await (await caches.open(NOW)).put(PAGE, r); await caches.delete(NEXT); } }
self.addEventListener('message', e => {
  if (e.data === 'check') e.waitUntil(check());   // 開いた直後と、アプリに戻ったときに画面から頼まれる
  if (e.data === 'use-new') e.waitUntil(useNew().catch(() => {}).then(() => { if (e.source) e.source.postMessage({ type: 'switched' }); })); });
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (q.mode === 'navigate' && u.origin === self.location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(NOW);
      if (u.searchParams.has('v')) { try { const r = await fetch(PAGE, { cache: 'no-store' }); if (r.ok) { await c.put(PAGE, r.clone()); await caches.delete(NEXT); return r; } } catch (x) {} }
      const h = await c.match(PAGE);
      if (h) { e.waitUntil(check()); return h; }
      const r = await fetch(q); if (r.ok) await c.put(PAGE, r.clone()); return r;
    })()); return;
  }
  if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(q.url)) {
    e.respondWith((async () => { const c = await caches.open(FONT), h = await c.match(q); if (h) return h; const r = await fetch(q); if (r.ok || r.type === 'opaque') c.put(q, r.clone()); return r; })());
  }
});
