// pages_mobile.py derives this version from the pages, worker and static files.
const VERSION = "muxue-h84-80efec858716b7f0";
const SHELL = [
  "index.html", "flowers.html", "cooking.html", "album.html", "gifts.html",
  "1.webp", "flower.png", "exchange.html", "exchange-sky.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(VERSION);
      await cache.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })));
      await Promise.allSettled(["gifts/0-0.webp", "gifts/0-1.webp", "gifts/0-2.webp", "gifts/0-3.webp", "gifts/0-4.webp", "gifts/0.webp", "gifts/0b.webp", "gifts/1-0.webp", "gifts/1-1.webp", "gifts/1-2.webp", "gifts/1-3.webp", "gifts/1-4.webp", "gifts/1.webp", "gifts/1b.webp", "gifts/2-0.webp", "gifts/2-1.webp", "gifts/2-2.webp", "gifts/2.webp", "gifts/2b.webp", "gifts/3-0.webp", "gifts/3-1.webp", "gifts/3-2.webp", "gifts/3-3.webp", "gifts/3.webp", "gifts/3b.webp", "gifts/4-0.webp", "gifts/4-1.webp", "gifts/4-2.webp", "gifts/4-3.webp", "gifts/4-4.webp", "gifts/4.webp", "gifts/4b.webp", "gifts/5-0.webp", "gifts/5-1.webp", "gifts/5-2.webp", "gifts/5-3.webp", "gifts/5-4.webp", "gifts/5.webp", "gifts/5b.webp", "gifts/6-0.webp", "gifts/6-1.webp", "gifts/6-2.webp", "gifts/6.webp", "gifts/6b.webp", "gifts/7-0.webp", "gifts/7-1.webp", "gifts/7-2.webp", "gifts/7-3.webp", "gifts/7-4.webp", "gifts/7-5.webp", "gifts/7.webp", "gifts/7b.webp", "gifts/8-0.webp", "gifts/8-1.webp", "gifts/8-2.webp", "gifts/8-3.webp", "gifts/8-4.webp", "gifts/8.webp", "gifts/8b.webp", "gifts/9-0.webp", "gifts/9-1.webp", "gifts/9-2.webp", "gifts/9-3.webp", "gifts/9-4.webp", "gifts/9.webp", "gifts/9b.webp"].map(u=>cache.add(new Request(u,{cache:"reload"}))));
    } catch (e) { /* 预缓存失败不阻塞激活，后续按需缓存 */ }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("muxue-h84-") && k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

const isSameOriginGet = (request, url) =>
  request.method === "GET" && url.origin === self.location.origin &&
  url.pathname.startsWith(new URL(self.registration.scope).pathname) &&
  !request.headers.has("range");

// The art filename contains the first eight bytes of the source SHA-256 digest.
async function validAsset(url, response) {
  if (!response || !response.ok) return false;
  const match = url.pathname.match(/\/art\/([a-f0-9]{16})\.(?:webp|png)$/);
  const type = response.headers.get("Content-Type") || "";
  if (/\.(png|webp|jpg)$/i.test(url.pathname) &&
      !/^(image\/|application\/octet-stream\b)/i.test(type)) return false;
  if (!match) return true;
  const data = await response.clone().arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", data);
  const prefix = Array.from(new Uint8Array(digest, 0, 8),
    byte => byte.toString(16).padStart(2, "0")).join("");
  return prefix === match[1];
}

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
        const page = url.pathname.slice(new URL(self.registration.scope).pathname.length) || "index.html";
        if (!SHELL.includes(page) || !page.endsWith(".html")) {
          return new Response("Offline", {status: 404});
        }
        return (await cache.match(page)) || new Response("Offline", {status: 503});
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(VERSION).catch(() => null);
    const retry = url.searchParams.has("imgRetry");
    url.searchParams.delete("imgRetry");
    const hit = cache && !retry && await cache.match(url.href);
    if (hit) {
      if (await validAsset(url, hit)) return hit;
      await cache.delete(url.href);
    }
    const response = await fetch(request, retry || hit ? {cache: "reload"} : {});
    if (!response.ok) return response;
    if (!await validAsset(url, response)) return Response.error();
    if (cache && response.type === "basic") {
      await cache.put(url.href, response.clone()).catch(() => {});
    }
    return response;
  })());
});

// 61d4e46123ebe8d88f7f8d128af067b4d5e6376f8a3bd9eaca25f81b615bebae