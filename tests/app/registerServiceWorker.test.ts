import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerServiceWorker } from '../../src/app/registerServiceWorker'

type Registrar = Parameters<typeof registerServiceWorker>[0]

afterEach(() => {
  vi.restoreAllMocks()
})

describe('registerServiceWorker', () => {
  it('앱 기준 주소의 sw.js 를 같은 범위로 등록한다', async () => {
    const register = vi.fn<NonNullable<Registrar>['register']>().mockResolvedValue(
      {} as ServiceWorkerRegistration,
    )
    await registerServiceWorker({ register }, './')
    expect(register).toHaveBeenCalledWith('./sw.js', { scope: './' })
  })

  it('등록이 실패하면 콘솔 오류로 남긴다', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const register = vi.fn<NonNullable<Registrar>['register']>().mockRejectedValue(new Error('거부'))
    await registerServiceWorker({ register }, './')
    expect(error).toHaveBeenCalledOnce()
  })

  it('서비스 워커를 지원하지 않는 브라우저에서는 아무것도 하지 않는다', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await registerServiceWorker(undefined, './')
    expect(error).not.toHaveBeenCalled()
  })
})
