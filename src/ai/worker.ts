import type { RoundAction } from '../engine/game/types'
import type { PlayerView } from '../engine/game/view'
import { createRng } from '../engine/tiles/rng'
import { decideNormal } from './normal'
import { decideStrong } from './strong'
import { decideStrongest } from './strongest'
import { decideWeak } from './weak'

export interface DecideRequest {
  id: number
  view: PlayerView
  level: 'weak' | 'normal' | 'strong' | 'strongest'
}

export type DecideResponse = { id: number; action: RoundAction } | { id: number; error: string }

/** 동점 후보를 고르는 난수. 같은 순서로 같은 요청이 오면 같은 결정을 내리도록 시드를 고정한다. */
const WORKER_SEED = 0x5eed
const rng = createRng(WORKER_SEED)

const DECIDERS: Record<DecideRequest['level'], (view: PlayerView, rng: () => number) => RoundAction> = {
  weak: decideWeak,
  normal: decideNormal,
  strong: decideStrong,
  strongest: decideStrongest,
}

function respond(response: DecideResponse): void {
  self.postMessage(response)
}

self.addEventListener('message', (event: MessageEvent<DecideRequest>) => {
  const { id, view, level } = event.data
  const decide = DECIDERS[level]
  try {
    respond({ id, action: decide(view, rng) })
  } catch (error) {
    // 던진 채로 두면 워커의 error 이벤트에는 요청 id 가 없어 어느 결정이 실패했는지 알 수 없다.
    respond({ id, error: error instanceof Error ? error.message : String(error) })
  }
})
