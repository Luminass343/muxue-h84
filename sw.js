/* 星布谷地 · 离线缓存 Service Worker
   只在 muxue-h84 站点作用域内工作；任何出错都直接走网络，不会阻止页面打开。
   发布新版本时若改了同名图片/图标，请把 VERSION 末尾日期或序号 +1。 */
const VERSION = "muxue-h84-v1-20261224";
const SHELL = [
  "index.html", "flowers.html", "cooking.html", "album.html",
  "1.webp", "flower.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(VERSION);
      await cache.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })));
    } catch (e) { /* 预缓存失败不阻塞激活，后续按需缓存 */ }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

const isSameOriginGet = (request, url) =>
  request.method === "GET" && url.origin === self.location.origin &&
  url.pathname.startsWith(new URL(self.registration.scope).pathname) &&
  !request.headers.has("range");

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (!isSameOriginGet(request, url)) return;

  // 页面导航：网络优先，失败时回退到缓存
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) {
          const cache = await caches.open(VERSION);
          cache.put(request, fresh.clone());
        }
        return fresh;
      } catch (e) {
        const cache = await caches.open(VERSION);
        const hit = await cache.match(request, { ignoreSearch: true }) ||
                    await cache.match("index.html");
        return hit || Response.error();
      }
    })());
    return;
  }

  // 其他静态资源：先用缓存，同时后台更新（stale-while-revalidate）
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(request, { ignoreSearch: true });
    const network = fetch(request).then((res) => {
      if (res && res.ok && res.type === "basic") cache.put(request, res.clone());
      return res;
    }).catch(() => null);
    if (hit) {
      event.waitUntil(network.catch(() => {}));
      return hit;
    }
    const res = await network;
    if (res) return res;
    const fallback = await caches.match(request, { ignoreSearch: true });
    return fallback || Response.error();
  })());
});
