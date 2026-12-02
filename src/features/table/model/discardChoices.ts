import type { RoundAction } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'

export type Discard = Extract<RoundAction, { type: 'discard' }>

export interface DiscardChoices {
  canRiichi: boolean
  riichiMode: boolean
  /** 지금 손패를 눌러 고를 수 있는 타패. 리치 선택 중이면 텐파이를 유지하는 리치 타패만이다. */
  choices: Discard[]
}

function discardsOf(view: PlayerView, riichi: boolean): Discard[] {
  return view.legal.filter((action): action is Discard => action.type === 'discard' && action.riichi === riichi)
}

/**
 * riichiSelectedFor 는 리치 버튼을 누른 그 국면의 뷰다. 국면이 바뀌어 뷰가 달라지면 선택은 저절로 풀린다
 * (리치를 누른 뒤 상대 응답 등으로 국면이 넘어갔는데 리치 타패만 열려 있으면 안 된다).
 */
export function discardChoices(view: PlayerView, riichiSelectedFor: PlayerView | null): DiscardChoices {
  const riichiDiscards = discardsOf(view, true)
  const riichiMode = riichiSelectedFor === view && riichiDiscards.length > 0
  return {
    canRiichi: riichiDiscards.length > 0,
    riichiMode,
    choices: riichiMode ? riichiDiscards : discardsOf(view, false),
  }
}
