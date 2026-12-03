import { describe, expect, it } from 'vitest'
import swTemplate from '../../public/sw.js?raw'
import {
  CACHE_PREFIX,
  cacheNameFor,
  injectPrecache,
  precacheUrls,
} from '../../build/serviceWorkerPrecache'

const bytes = (text: string) => new TextEncoder().encode(text)

describe('precacheUrls', () => {
  it('산출물 전부를 서비스 워커 기준 상대 주소로 담고 서비스 워커 자신은 뺀다', () => {
    const urls = precacheUrls([
      'sw.js',
      'index.html',
      'assets\\worker-AbC.js',
      'assets/index-123.js',
      'icons/icon-192.png',
      'manifest.webmanifest',
    ])
    expect(urls).toEqual([
      './assets/index-123.js',
      './assets/worker-AbC.js',
      './icons/icon-192.png',
      './index.html',
      './manifest.webmanifest',
    ])
  })
})

describe('cacheNameFor', () => {
  const files = [
    { path: 'index.html', bytes: bytes('<html>') },
    { path: 'assets/a.js', bytes: bytes('a') },
  ]

  it('앱 접두어로 시작하고 같은 내용이면 순서와 무관하게 같은 이름이다', async () => {
    const name = await cacheNameFor(files)
    expect(name.startsWith(CACHE_PREFIX)).toBe(true)
    expect(await cacheNameFor([...files].reverse())).toBe(name)
  })

  it('파일 내용이나 경로가 하나라도 바뀌면 이름이 바뀐다', async () => {
    const name = await cacheNameFor(files)
    const changedContent = [files[0]!, { path: 'assets/a.js', bytes: bytes('b') }]
    const changedPath = [files[0]!, { path: 'assets/b.js', bytes: bytes('a') }]
    expect(await cacheNameFor(changedContent)).not.toBe(name)
    expect(await cacheNameFor(changedPath)).not.toBe(name)
  })
})

describe('injectPrecache', () => {
  const values = { cacheName: `${CACHE_PREFIX}abc`, urls: ['./index.html', './assets/a.js'] }

  it('실제 public/sw.js 의 자리표시를 빠짐없이 채운다', () => {
    const output = injectPrecache(swTemplate, values)
    expect(output).not.toMatch(/__PWA_[A-Z_]+__/)
    expect(output).toContain(JSON.stringify(values.urls))
    expect(output).toContain(JSON.stringify(values.cacheName))
    expect(output).toContain(JSON.stringify(CACHE_PREFIX))
  })

  it('미리 담을 때 HTTP 캐시를 거치지 않고 서버에서 새로 받는다', () => {
    // 해시 없는 index.html 이 HTTP 캐시(Pages max-age=600)에서 옛것으로 담기면 새 캐시가 옛 자산을 가리킨다.
    expect(swTemplate).toMatch(/cache\.addAll\(\s*PRECACHE_URLS\.map\(\s*\(url\)\s*=>\s*new Request\(url,\s*\{\s*cache:\s*"reload"\s*\}\)/)
  })

  it('화면 주소는 HTTP 캐시의 옛 index.html 대신 서버에 새로 확인한다', () => {
    // 브라우저가 index.html 을 max-age=600 동안 재사용하면 배포 직후 10분간 옛 버전이 열린다(2026-12-03 실제로 겪음).
    expect(swTemplate).toMatch(/fetch\(request,\s*\{\s*cache:\s*"no-cache"\s*\}\)/)
  })

  it('이미 채운 결과에 다시 넣으려 하면 조용히 넘어가지 않고 실패한다', () => {
    const output = injectPrecache(swTemplate, values)
    expect(() => injectPrecache(output, values)).toThrow()
  })
})
