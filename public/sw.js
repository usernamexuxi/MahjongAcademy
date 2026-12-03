// 이 파일은 빌드 때 vite.config.ts 의 서비스 워커 플러그인이 자리표시를 채워 dist/sw.js 로 낸다.
const CACHE_PREFIX = "__PWA_CACHE_PREFIX__";
const CACHE_NAME = "__PWA_CACHE_NAME__";
const PRECACHE_URLS = ["__PWA_PRECACHE_URLS__"];

// 상대 주소는 서비스 워커 위치 기준이라 저장소 이름(배포 경로)과 무관하게 맞는다.
const toAbsolute = (path) => new URL(path, self.location.href).href;
const PRECACHED = new Set(PRECACHE_URLS.map(toAbsolute));
const INDEX_URL = toAbsolute("./index.html");

// skipWaiting 을 부르지 않는다: 대국 중인 옛 화면이 아직 받지 않은 옛 AI 워커 파일을 나중에 요청할 수 있어,
// 새 버전은 앱 창이 모두 닫힌 뒤 다음 실행 때 넘어가게 한다.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)));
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
async function networkFirstNavigation(request) {
  try {
    return await fetch(request);
  } catch (networkError) {
    const cached = await caches.match(INDEX_URL, MATCH_OPTIONS);
    if (cached) return cached;
    throw networkError;
  }
}

// 해시가 붙은 산출물은 내용이 바뀌면 이름이 바뀌므로 캐시가 언제나 맞다.
// ignoreVary: 서버가 `Vary: Origin` 을 붙이면 crossorigin 모듈·CSS 요청(Origin 있음)이
// 미리 담은 요청(Origin 없음)과 어긋나 오프라인에서 못 찾는다(vite preview 실측). 내용이 같으니 무시해도 된다.
const MATCH_OPTIONS = { cacheName: CACHE_NAME, ignoreVary: true };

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
