import { blockOf } from '../../../engine/hand/decompose'
import { parseKinds } from '../../../engine/tiles/notation'
import type { TileKind } from '../../../engine/tiles/tile'
import type { CallQuestion } from '../content/types'
import { onlyKind } from './judge'

export type CallVerdict = 'ok' | 'chiOnlyFromLeft' | 'noRun' | 'needPair' | 'needTriplet'

const PON_FROM_HAND = 2
const KAN_FROM_HAND = 3

type CallCase = Pick<CallQuestion, 'hand' | 'tile' | 'from' | 'call'>

/**
 * 울 수 있는지와 못 하는 이유. 대국 엔진(calls.ts)과 같은 규칙이다: 치는 상가(바로 앞 차례)에게서만,
 * 퐁·깡은 누구에게서나. 몸통 모양 판정은 엔진의 blockOf 를 그대로 쓴다.
 */
export function callVerdict({ hand, tile, from, call }: CallCase): CallVerdict {
  const kinds = parseKinds(hand)
  const called = onlyKind(tile)
  const sameCount = kinds.filter((kind) => kind === called).length
  if (call === 'pon') return sameCount >= PON_FROM_HAND ? 'ok' : 'needPair'
  if (call === 'kan') return sameCount >= KAN_FROM_HAND ? 'ok' : 'needTriplet'
  if (from !== 'left') return 'chiOnlyFromLeft'
  return hasRunWith(kinds, called) ? 'ok' : 'noRun'
}

function hasRunWith(kinds: readonly TileKind[], called: TileKind): boolean {
  const distinct = [...new Set(kinds)]
  return distinct.some((a, i) => distinct.slice(i + 1).some((b) => blockOf([a, b, called])?.type === 'shuntsu'))
}
