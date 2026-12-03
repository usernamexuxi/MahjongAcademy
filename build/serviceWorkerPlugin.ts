import type { Plugin, Rollup } from 'vite'
import {
  type BuiltFile,
  SERVICE_WORKER_FILE,
  cacheNameFor,
  injectPrecache,
  precacheUrls,
} from './serviceWorkerPrecache.ts'

type PluginFs = Rollup.PluginContext['fs']

/**
 * 빌드가 다 써진 뒤 outDir 전체(번들·AI 워커·public 복사본)를 읽어 dist/sw.js 에 미리 담을 목록과 캐시 이름을 채운다.
 * 번들 목록이 아니라 실제로 써진 파일을 읽는 까닭: public 파일과 워커 청크까지 "배포되는 그대로"를 담기 위해서다.
 */
export function serviceWorkerPrecache(): Plugin {
  return {
    name: 'service-worker-precache',
    apply: 'build',
    async writeBundle(outputOptions) {
      const outDir = outputOptions.dir
      if (!outDir) throw new Error('서비스 워커 목록을 만들려면 build.outDir 가 필요하다')
      const paths = await listFiles(this.fs, outDir, '')
      if (!paths.includes(SERVICE_WORKER_FILE)) {
        throw new Error(`${outDir}/${SERVICE_WORKER_FILE} 가 없다(public/${SERVICE_WORKER_FILE} 확인)`)
      }
      const files: BuiltFile[] = await Promise.all(
        paths.map(async (path) => ({ path, bytes: await this.fs.readFile(`${outDir}/${path}`) })),
      )
      const swPath = `${outDir}/${SERVICE_WORKER_FILE}`
      const template = await this.fs.readFile(swPath, { encoding: 'utf8' })
      const output = injectPrecache(template, {
        cacheName: await cacheNameFor(files),
        urls: precacheUrls(paths),
      })
      await this.fs.writeFile(swPath, output)
    },
  }
}

async function listFiles(fs: PluginFs, root: string, prefix: string): Promise<string[]> {
  const entries = await fs.readdir(prefix ? `${root}/${prefix}` : root, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name
      return entry.isDirectory() ? listFiles(fs, root, path) : [path]
    }),
  )
  return nested.flat()
}
