import { parseKinds } from '../../../engine/tiles/notation'
import type { TileKind } from '../../../engine/tiles/tile'
import type { FuritenQuestion } from '../content/types'
import { waitsOf } from './judge'

type FuritenCase = Pick<FuritenQuestion, 'hand' | 'discards'>

/** 내 대기패 가운데 이미 내가 버린 것. 하나라도 있으면 후리텐(振聴)이다. */
export function discardedWaits({ hand, discards }: FuritenCase): TileKind[] {
  const discarded = new Set(parseKinds(discards))
  return waitsOf(hand).filter((kind) => discarded.has(kind))
}

/** 후리텐은 론만 막는다. 쯔모는 후리텐이어도 된다. */
export function canRon(question: FuritenCase): boolean {
  return discardedWaits(question).length === 0
}
