import { PRIORITY } from '../../../engine/game/calls'
import type { CallButton } from '../content/types'

function rankOf(button: CallButton): number {
  const rank = PRIORITY.findIndex((group) => group.some((type) => type === button))
  if (rank < 0) throw new Error(`선언 우선순위에 없는 버튼입니다: ${button}`)
  return rank
}

/** 보기 가운데 엔진 우선순위(론 > 퐁·깡 > 치)가 가장 앞선 선언. */
export function firstCall(choices: readonly CallButton[]): CallButton {
  const [first, ...rest] = choices
  if (first === undefined) throw new Error('보기가 비었습니다')
  return rest.reduce((best, button) => (rankOf(button) < rankOf(best) ? button : best), first)
}
