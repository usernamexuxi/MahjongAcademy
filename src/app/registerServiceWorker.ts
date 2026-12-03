type ServiceWorkerRegistrar = Pick<ServiceWorkerContainer, 'register'>

/**
 * 오프라인 실행용 서비스 워커를 등록한다. 등록 실패는 아직 알릴 화면이 없어 콘솔 오류로 남긴다.
 * @param container 서비스 워커를 지원하지 않는 브라우저에서는 undefined — 그때는 온라인으로만 동작한다.
 * @param baseUrl 앱 기준 주소. 상대 기준('./')이면 문서 위치 기준으로 풀려 배포 경로와 무관하게 맞는다.
 */
export async function registerServiceWorker(
  container: ServiceWorkerRegistrar | undefined,
  baseUrl: string,
): Promise<void> {
  if (!container) return
  try {
    await container.register(`${baseUrl}sw.js`, { scope: baseUrl })
  } catch (error) {
    console.error('오프라인 실행 준비(서비스 워커 등록)에 실패했다', error)
  }
}

const WEB_PROTOCOLS: ReadonlySet<string> = new Set(['https:', 'http:'])

/**
 * 웹 서버에서 받은 문서인지. PC 설치판(Electron)은 파일 주소(file:)로 열려 파일이 이미 로컬이다.
 * 거기에 캐시를 한 겹 더 두면 설치판을 새 버전으로 바꾼 뒤에도 옛 캐시가 화면을 내줄 수 있어 웹 주소일 때만 등록한다.
 */
export function isServedOverWeb(protocol: string): boolean {
  return WEB_PROTOCOLS.has(protocol)
}
