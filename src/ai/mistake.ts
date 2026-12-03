import type { RoundAction } from '../engine/game/types'
import type { PlayerView } from '../engine/game/view'
import { shantenOf } from './eval'
import { candidateKinds, pick, tileToDiscard, type Discard } from './normal'

function shantenWithout(view: PlayerView, tileId: number): number {
  return shantenOf(
    view.hand.filter((tile) => tile.id !== tileId),
    view.melds[view.seat].length,
  )
}

/**
 * 사람다운 실수: rate 확률로 고른 타패 대신 샹텐은 같은 다른 패를 버린다(유효패·안전이 조금 나쁠 수 있다).
 * 리치 선언·리치 중 타패·타패가 아닌 행동은 그대로 둔다. 언제나 view.legal 의 원소를 돌려준다.
 */
export function slip(view: PlayerView, action: RoundAction, rng: () => number, rate: number): RoundAction {
  if (action.type !== 'discard' || action.riichi || view.riichi[view.seat] !== 'none') return action
  if (rng() >= rate) return action
  const plain = view.legal.filter((candidate): candidate is Discard => candidate.type === 'discard' && !candidate.riichi)
  const chosen = view.hand.find((tile) => tile.id === action.tileId)
  if (chosen === undefined) return action
  const shanten = shantenWithout(view, action.tileId)
  const others = candidateKinds(view, plain).filter(
    (kind) => kind !== chosen.kind && shantenWithout(view, tileToDiscard(view, plain, kind).id) === shanten,
  )
  if (others.length === 0) return action
  const tile = tileToDiscard(view, plain, pick(others, rng))
  return plain.find((candidate) => candidate.tileId === tile.id) ?? action
}
