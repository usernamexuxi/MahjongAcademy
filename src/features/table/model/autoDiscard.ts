import type { RoundAction } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'

/**
 * 리치 중 쯔모 차례에 고를 것이 쯔모패 버리기 하나뿐이면 그 타패. 쯔모 화료·안깡처럼 사람이 고를 것이
 * 남아 있으면 null 이다(자동으로 넘기면 화료를 놓친다).
 */
export function autoDiscardFor(view: PlayerView): RoundAction | null {
  if (view.riichi[view.seat] === 'none') return null
  const [only, ...rest] = view.legal
  if (only === undefined || rest.length > 0 || only.type !== 'discard') return null
  return only
}
