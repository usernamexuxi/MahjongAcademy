export const SERVICE_WORKER_FILE = 'sw.js'

/**
 * GitHub Pages 는 한 사용자의 저장소 전부가 같은 출처(<user>.github.io)를 쓰므로 캐시 저장소도 공유된다.
 * 옛 캐시를 지울 때 남의 앱 캐시를 건드리지 않도록 이 앱만의 접두어로 가려낸다.
 */
export const CACHE_PREFIX = 'riichi-mahjong-'

const PLACEHOLDERS = {
  prefix: '"__PWA_CACHE_PREFIX__"',
  cacheName: '"__PWA_CACHE_NAME__"',
  urls: '["__PWA_PRECACHE_URLS__"]',
} as const

const HASH_HEX_LENGTH = 12

export interface BuiltFile {
  path: string
  bytes: Uint8Array
}

export interface PrecacheValues {
  cacheName: string
  urls: readonly string[]
}

/** 빌드 산출물 경로(outDir 기준)를 서비스 워커 위치 기준 상대 주소로 바꾼다. 서비스 워커 자신은 담지 않는다. */
export function precacheUrls(paths: readonly string[]): string[] {
  return paths
    .map((path) => path.replaceAll('\\', '/'))
    .filter((path) => path !== SERVICE_WORKER_FILE)
    .sort()
    .map((path) => `./${path}`)
}

/** 산출물의 경로와 내용 전부로 캐시 이름을 만든다. 빌드 결과가 한 바이트라도 바뀌면 이름이 바뀐다. */
export async function cacheNameFor(files: readonly BuiltFile[]): Promise<string> {
  const encoder = new TextEncoder()
  const parts: Uint8Array[] = []
  const sorted = [...files].sort((a, b) => (a.path < b.path ? -1 : 1))
  for (const file of sorted) {
    parts.push(encoder.encode(`${file.path}\0${file.bytes.length}\0`), file.bytes)
  }
  const joined = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let offset = 0
  for (const part of parts) {
    joined.set(part, offset)
    offset += part.length
  }
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', joined))
  const hex = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${CACHE_PREFIX}${hex.slice(0, HASH_HEX_LENGTH)}`
}

/**
 * public/sw.js 의 자리표시를 실제 값으로 채운다.
 * 자리표시가 정확히 한 번씩 있지 않으면 던진다 — 조용히 넘어가면 캐시 이름이 고정된 서비스 워커가 배포된다.
 */
export function injectPrecache(template: string, values: PrecacheValues): string {
  const replacements: [string, string][] = [
    [PLACEHOLDERS.prefix, JSON.stringify(CACHE_PREFIX)],
    [PLACEHOLDERS.cacheName, JSON.stringify(values.cacheName)],
    [PLACEHOLDERS.urls, JSON.stringify(values.urls)],
  ]
  let output = template
  for (const [placeholder, value] of replacements) {
    const count = output.split(placeholder).length - 1
    if (count !== 1) {
      throw new Error(`sw.js 에 자리표시 ${placeholder} 가 ${count}번 있다(정확히 1번이어야 한다)`)
    }
    output = output.replace(placeholder, value)
  }
  return output
}
