import { useState } from 'react'
import type { RoundAction } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'

type Discard = Extract<RoundAction, { type: 'discard' }>

export interface HandChoices {
  canRiichi: boolean
  riichiMode: boolean
  startRiichi(): void
  cancelRiichi(): void
  /** 지금 누를 수 있는 손패 id. 리치 선택 중이면 텐파이를 유지하는 패만이다. */
  enabledIds: ReadonlySet<number>
  discard(tileId: number): void
}

function discardsOf(view: PlayerView, riichi: boolean): Discard[] {
  return view.legal.filter((action): action is Discard => action.type === 'discard' && action.riichi === riichi)
}

export function useHandChoices(view: PlayerView, act: (action: RoundAction) => void): HandChoices {
  // 리치 선택은 그것을 시작한 국면에서만 유효하다. 국면이 바뀌면 저절로 풀리도록 뷰를 기억한다.
  const [riichiFor, setRiichiFor] = useState<PlayerView | null>(null)
  const riichiDiscards = discardsOf(view, true)
  const riichiMode = riichiFor === view && riichiDiscards.length > 0
  const choices = riichiMode ? riichiDiscards : discardsOf(view, false)

  return {
    canRiichi: riichiDiscards.length > 0,
    riichiMode,
    startRiichi: () => setRiichiFor(view),
    cancelRiichi: () => setRiichiFor(null),
    enabledIds: new Set(choices.map((action) => action.tileId)),
    discard: (tileId) => {
      const chosen = choices.find((action) => action.tileId === tileId)
      if (chosen === undefined) throw new Error(`버릴 수 없는 패입니다: ${tileId}`)
      act(chosen)
    },
  }
}
