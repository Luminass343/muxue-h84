// stable/build.py derives this version from the pages, worker and static files.
const VERSION = "muxue-h84-ff0a980d4c8d53f2";
const SHELL = [
  "index.html", "flowers.html", "cooking.html", "album.html", "gifts.html",
  "1.webp", "flower.png", "exchange.html", "exchange-sky.webp","exchange-icons-57ef6ebbde1ac980.js","exchange-icons-c6b14c788f8b3705.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const current=await caches.open(VERSION)
    const known={"0-0.webp": "d1e3a4e22f515775", "0-1.webp": "c42e4cdee7e5a759", "0-2.webp": "e1a666da1162ce2f", "0-3.webp": "61ec8745fa7fd852", "0-4.webp": "eb07d7f97a4789c9", "0.webp": "4f2f86df975ca1a7", "0b.webp": "73e219f4fca932ce", "1-0.webp": "7434d74e4ae75d5a", "1-1.webp": "b67f7ff6cd5c6453", "1-2.webp": "f7a9b85998e4215a", "1-3.webp": "f6937738870977ad", "1-4.webp": "35523b94e5f285b2", "1.webp": "72c813df84b39481", "1b.webp": "1cca2d592b9671cf", "2-0.webp": "27782fe996aa9a68", "2-1.webp": "1ee1ae31669054d4", "2-2.webp": "c93ee4b111a366b2", "2.webp": "b1f9bd91db9a5494", "2b.webp": "baaef491f6bfa3e2", "3-0.webp": "3385e7f94857b6f3", "3-1.webp": "d451455fe4218ea1", "3-2.webp": "bbfbdca4f655ea65", "3-3.webp": "10e597048a7a01b0", "3.webp": "aa8943240be19c34", "3b.webp": "44778032de71b8c7", "4-0.webp": "73c856d0bb225ff1", "4-1.webp": "cebcd9f30b91d663", "4-2.webp": "eab9e1e18ac35348", "4-3.webp": "698dd5a5b61a9054", "4-4.webp": "d594f8b3dd79cf1a", "4.webp": "24591c6274151d3e", "4b.webp": "7b3b9fd76723d2d2", "5-0.webp": "f91f564e6519fa5e", "5-1.webp": "e05c130ab9f7e396", "5-2.webp": "1eec761bb57981d8", "5-3.webp": "7f271941cf3d4e58", "5-4.webp": "c72a0032d571c8f7", "5.webp": "f411825bec9cd97e", "5b.webp": "c601826782721a3a", "6-0.webp": "740de76cb4d38b86", "6-1.webp": "b51ac9cf48fe8ff8", "6-2.webp": "497e86e24bf13ef3", "6.webp": "ae8776d9113016c7", "6b.webp": "64485e4a54a47688", "7-0.webp": "e016c1440f038eb3", "7-1.webp": "daa754fea99f782b", "7-2.webp": "eacd3c005e070a72", "7-3.webp": "539945619513cbe8", "7-4.webp": "99149bc2b7410bf6", "7-5.webp": "a1e665b981b1633b", "7.webp": "9cb011e0deeb442f", "7b.webp": "2db7f5bfe8a7e478", "8-0.webp": "43afdc3725cf3338", "8-1.webp": "e189cf317cfe9c4c", "8-2.webp": "8881c0a281718b93", "8-3.webp": "017abf80270386f6", "8-4.webp": "a1a8f43cbfe7ed8e", "8.webp": "fe5708bd1cfb9b64", "8b.webp": "e473e2ace7b6072e", "9-0.webp": "7977165d60c65ffe", "9-1.webp": "ebfb500585017f13", "9-2.webp": "7ca82e304a4cab8b", "9-3.webp": "35b69219de729785", "9-4.webp": "0dd2c608655f26df", "9.webp": "485716c85694d618", "9b.webp": "a2043ecc069c40e7"}
    for(const key of keys.filter(k=>k.startsWith('muxue-h84-')&&k!==VERSION)){
      const previous=await caches.open(key)
      const urls=(await previous.keys()).filter(r=>new URL(r.url).pathname.includes('/gifts/'))
      await Promise.allSettled(urls.map(async r=>{
        const f=new URL(r.url).pathname.split('/').pop()
        if(!known[f])return
        const img=await previous.match(r)
        const hash=await crypto.subtle.digest('SHA-256',await img.clone().arrayBuffer())
        if(Array.from(new Uint8Array(hash,0,8),b=>b.toString(16).padStart(2,'0')).join('')===known[f])await current.put(r,img)
      }))
    }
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
  if (request.mode === "navigate" && url.pathname===new URL("flowers.html",self.registration.scope).pathname){
    event.respondWith(caches.open(VERSION).then(c=>c.match("flowers.html")).then(hit=>hit||fetch(request)))
    return
  }
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) {
          const cache = await caches.open(VERSION);
          const path=url.pathname.slice(new URL(self.registration.scope).pathname.length)||'index.html';
          if((SHELL.includes(path)||path==="farm.html"))await cache.put(path,fresh.clone()).catch(()=>{});
        }
        if(!fresh.ok)throw Error();return fresh;
      } catch (e) {
        const cache = await caches.open(VERSION);
        const page = url.pathname.slice(new URL(self.registration.scope).pathname.length) || "index.html";
        if ((!SHELL.includes(page)&&page!=="farm.html") || !page.endsWith(".html")) {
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