import { useState } from 'react'
import type { RoundAction } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import { discardChoices } from './discardChoices'

export interface HandChoices {
  canRiichi: boolean
  riichiMode: boolean
  startRiichi(): void
  cancelRiichi(): void
  /** 지금 누를 수 있는 손패 id. 리치 선택 중이면 텐파이를 유지하는 패만이다. */
  enabledIds: ReadonlySet<number>
  discard(tileId: number): void
}

export function useHandChoices(view: PlayerView, act: (action: RoundAction) => void): HandChoices {
  const [riichiFor, setRiichiFor] = useState<PlayerView | null>(null)
  const { canRiichi, riichiMode, choices } = discardChoices(view, riichiFor)

  return {
    canRiichi,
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
