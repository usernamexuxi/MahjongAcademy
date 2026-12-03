import type { RoundAction } from '../engine/game/types'
import type { PlayerView } from '../engine/game/view'
import type { AiPlayer } from './players'
import type { DecideRequest, DecideResponse } from './worker'

export type { AiLevel, AiPlayer } from './players'

export interface AiClient {
  /** AI 의 행동. 워커가 실패하거나 dispose 되면 reject 된다. */
  decide(view: PlayerView, player: AiPlayer): Promise<RoundAction>
  /** 워커를 끝내고 아직 답을 받지 못한 결정을 모두 reject 한다. */
  dispose(): void
}

interface Pending {
  resolve: (action: RoundAction) => void
  reject: (error: Error) => void
}

/** AI 계산(샹텐·유효패)이 화면을 멈추지 않도록 Web Worker 에서 돌린다. */
export function createAiClient(): AiClient {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  const pending = new Map<number, Pending>()
  let nextId = 0
  let disposedError: Error | null = null

  const rejectAll = (error: Error) => {
    for (const entry of pending.values()) entry.reject(error)
    pending.clear()
  }

  worker.addEventListener('message', (event: MessageEvent<DecideResponse>) => {
    const response = event.data
    const entry = pending.get(response.id)
    if (entry === undefined) return
    pending.delete(response.id)
    if ('error' in response) entry.reject(new Error(`AI 결정 실패: ${response.error}`))
    else entry.resolve(response.action)
  })
  // 워커 자체가 죽으면(로드 실패·처리되지 않은 예외) 어느 요청의 답도 오지 않으므로 전부 실패시킨다.
  worker.addEventListener('error', (event) => rejectAll(new Error(`AI 워커 오류: ${event.message}`)))
  worker.addEventListener('messageerror', () => rejectAll(new Error('AI 워커 응답을 읽을 수 없습니다')))

  return {
    decide(view, player) {
      if (disposedError !== null) return Promise.reject(disposedError)
      const id = nextId++
      return new Promise<RoundAction>((resolve, reject) => {
        pending.set(id, { resolve, reject })
        const request: DecideRequest = { id, view, player }
        try {
          worker.postMessage(request)
        } catch (error) {
          pending.delete(id)
          reject(error instanceof Error ? error : new Error(String(error)))
        }
      })
    },
    dispose() {
      disposedError = new Error('AI 워커가 이미 종료되었습니다')
      worker.terminate()
      rejectAll(disposedError)
    },
  }
}
