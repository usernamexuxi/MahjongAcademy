// 이 파일은 빌드 때 vite.config.ts 의 서비스 워커 플러그인이 자리표시를 채워 dist/sw.js 로 낸다.
const CACHE_PREFIX = "riichi-mahjong-";
const CACHE_NAME = "riichi-mahjong-a4eb4da6f9ec";
const PRECACHE_URLS = ["./assets/index-Cmv8fXvW.js","./assets/index-LgtDUK9u.css","./assets/worker-CnYkoySM.js","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon.svg","./index.html","./manifest.webmanifest"];

// 상대 주소는 서비스 워커 위치 기준이라 저장소 이름(배포 경로)과 무관하게 맞는다.
const toAbsolute = (path) => new URL(path, self.location.href).href;
const PRECACHED = new Set(PRECACHE_URLS.map(toAbsolute));
const INDEX_URL = toAbsolute("./index.html");

// 캐시 이름이 빌드 내용 전체로 정해지므로, 이름이 같은 캐시 안의 파일은 해시 없는 것(index.html·아이콘)까지 그 빌드의 것이다.
// ignoreVary: 서버가 `Vary: Origin` 을 붙이면 crossorigin 모듈·CSS 요청(Origin 있음)이
// 미리 담은 요청(Origin 없음)과 어긋나 오프라인에서 못 찾는다(vite preview 실측). 같은 빌드의 같은 파일이니 무시해도 된다.
const MATCH_OPTIONS = { cacheName: CACHE_NAME, ignoreVary: true };

// skipWaiting 을 부르지 않는다: 대국 중인 옛 화면이 아직 받지 않은 옛 AI 워커 파일을 나중에 요청할 수 있어,
// 새 버전은 앱 창이 모두 닫힌 뒤 다음 실행 때 넘어가게 한다.
// 그래서 백그라운드에 남아 있는 설치형 앱은 창을 닫기 전까지 한동안 옛 버전에 머문다.
// cache: "reload": 해시 없는 index.html 등을 HTTP 캐시(GitHub Pages max-age=600)에서 옛것으로 받아 담으면
// 새 캐시가 이 캐시에 없는 옛 해시 자산을 가리켜 오프라인 실행이 깨지고, 다음 배포 전까지 고쳐지지 않는다.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: "reload" })))),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// 화면 주소는 새 배포를 먼저 받아 보고, 안 되면(오프라인) 캐시의 index.html 로 연다.
// 네트워크에서 받은 index.html 은 캐시에 넣지 않는다 — 이 캐시에 없는 새 해시 파일을 가리키게 되면 오프라인에서 깨진다.
// no-cache: 브라우저 HTTP 캐시(Pages max-age=600)의 옛 index.html 을 그대로 쓰면 배포 뒤 10분간 옛 버전이 열린다.
async function networkFirstNavigation(request) {
  try {
    return await fetch(request, { cache: "no-cache" });
  } catch (networkError) {
    const cached = await caches.match(INDEX_URL, MATCH_OPTIONS);
    if (cached) return cached;
    throw networkError;
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request, MATCH_OPTIONS);
  return cached ?? fetch(request);
}

// 미리 담은 목록에 있는 같은 출처 요청만 가로챈다. 나머지는 브라우저 기본 동작에 맡긴다.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }
  if (PRECACHED.has(url.href)) event.respondWith(cacheFirst(request));
});
