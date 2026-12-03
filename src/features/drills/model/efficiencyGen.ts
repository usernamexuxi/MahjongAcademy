import { toCounts } from '../../../engine/hand/counts'
import { shanten } from '../../../engine/hand/shanten'
import { createRng } from '../../../engine/tiles/rng'
import type { TileKind } from '../../../engine/tiles/tile'
import type { EfficiencyProblem } from '../content/types'
import { analyzeDiscards } from './efficiency'
import { handKinds, notationOf, pickIndex, randomCompleteHand, randomDrawableKind, type Rng } from './randomHand'

const MAX_SWAPS = 3
const MAX_TRIES = 200
const CLOSED_HAND = 0

/**
 * 완성형에서 1~3장을 다른 패로 바꿔 「거의 다 된 손」을 만든다. 아무 14장이나 뽑으면 대개 4샹텐 이상이라
 * 고민할 거리가 흐려진다.
 */
function nearlyComplete(rng: Rng): TileKind[] {
  const kinds = handKinds(randomCompleteHand(rng))
  const swaps = 1 + pickIndex(rng, MAX_SWAPS)
  for (let i = 0; i < swaps; i++) {
    const at = pickIndex(rng, kinds.length)
    const others = kinds.filter((_, index) => index !== at)
    kinds[at] = randomDrawableKind(rng, others)
  }
  return kinds
}

/** 이미 화료한 손이거나, 무엇을 버려도 정답인 손은 문제가 되지 않는다. */
function isMeaningful(kinds: readonly TileKind[]): boolean {
  if (shanten(toCounts(kinds), CLOSED_HAND).min < 0) return false
  const { best, options } = analyzeDiscards(notationOf(kinds))
  return best.length < options.length
}

/** 시드 하나로 늘 같은 문제가 나온다. 시드는 화면 쪽에서 정한다(엔진·모델은 Math.random 을 쓰지 않는다). */
export function generateEfficiencyProblem(seed: number): EfficiencyProblem {
  const rng = createRng(seed)
  for (let tries = 0; tries < MAX_TRIES; tries++) {
    const kinds = nearlyComplete(rng)
    if (isMeaningful(kinds)) return { id: `random-${seed}`, hand: notationOf(kinds) }
  }
  throw new Error(`문제를 만들지 못했습니다: 시드 ${seed}`)
}
