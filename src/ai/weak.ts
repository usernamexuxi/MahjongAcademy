import type { RoundAction } from '../engine/game/types'
import type { PlayerView } from '../engine/game/view'
import { bestDiscardKinds } from './eval'
import { decideNormal } from './normal'

type Discard = Extract<RoundAction, { type: 'discard' }>

/** 자기 차례에 효율이 가장 좋은 패 대신 아무 패나 버리는 비율. 처음 치는 사람도 화료할 틈이 생길 만큼만 약하게 한다. */
const MISTAKE_RATE = 0.35

function pick<T>(items: readonly T[], rng: () => number): T | undefined {
  return items[Math.floor(rng() * items.length)]
}

/** 리치 없는 타패 중 보통 AI 가 고르지 않을 kind 의 것. 모두 같은 효율이면 빈 배열. */
function worseDiscards(view: PlayerView): Discard[] {
  const plain = view.legal.filter((action): action is Discard => action.type === 'discard' && !action.riichi)
  const kindOf = (action: Discard) => view.hand.find((tile) => tile.id === action.tileId)?.kind
  const kinds = [...new Set(plain.map(kindOf).filter((kind): kind is number => kind !== undefined))]
  const best = new Set(bestDiscardKinds(view, kinds))
  return plain.filter((action) => {
    const kind = kindOf(action)
    return kind !== undefined && !best.has(kind)
  })
}

function isFreeDiscardTurn(view: PlayerView): boolean {
  const ownTurn = view.legal.some((action) => action.type === 'discard')
  const winnable = view.legal.some((action) => action.type === 'tsumo')
  return ownTurn && !winnable && view.riichi[view.seat] === 'none'
}

/**
 * 약한 AI. 보통 AI 와 같되, 자기 차례 타패에서 MISTAKE_RATE 비율로 덜 좋은 패를 버린다.
 * 화료·울음 판단은 보통 AI 그대로다. 난수는 받은 rng(시드 고정)만 쓰고 언제나 view.legal 의 원소를 돌려준다.
 */
export function decideWeak(view: PlayerView, rng: () => number): RoundAction {
  if (!isFreeDiscardTurn(view) || rng() >= MISTAKE_RATE) return decideNormal(view, rng)
  return pick(worseDiscards(view), rng) ?? decideNormal(view, rng)
}
