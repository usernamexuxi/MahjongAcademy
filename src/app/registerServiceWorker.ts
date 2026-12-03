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
