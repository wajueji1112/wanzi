/* 丸子小食堂 · 离线缓存
 * 策略：网络优先 + 成功就存一份副本；断网时用缓存兜底。
 * 这样永远不会出现「更新了还是旧版本」的问题，同时断网也能打开看菜谱。
 */
const CACHE = 'wanzi-cache-v1';
const CORE = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './data.js',
  './library.js',
  './season.js',
  './cloud.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(CORE.map((f) => c.add(new Request(f, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // 只管自己站点的文件；Supabase 的接口和照片不碰
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => {
          if (hit) return hit;
          if (req.mode === 'navigate') {
            return caches.match(new URL('index.html', self.registration.scope).href);
          }
          return Response.error();
        })
      )
  );
});
