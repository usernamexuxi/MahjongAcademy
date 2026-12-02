import type { TileKind } from '../tiles/tile'
import type { YakuId } from '../yaku/types'
import type { Meld, Seat } from './types'

const DRAGONS: readonly TileKind[] = [31, 32, 33]
const WINDS: readonly TileKind[] = [27, 28, 29, 30]

function tripletKind(meld: Meld): TileKind | undefined {
  return meld.type === 'chi' ? undefined : meld.tiles[0]?.kind
}

/** 남이 준 패로 만든 울음이면 그 자리. 안깡이나 손 안의 커쯔는 준 사람이 없다. */
function feeder(meld: Meld | undefined): Seat | null {
  if (meld === undefined || meld.type === 'ankan') return null
  return meld.calledFrom
}

/** kinds 의 커쯔·깡쯔 울음이 정확히 need 개일 때 마지막(확정시킨) 울음. 가깡은 원래 퐁 자리에 있다. */
function confirmingMeld(melds: readonly Meld[], kinds: readonly TileKind[], need: number): Meld | undefined {
  const matching = melds.filter((meld) => {
    const kind = tripletKind(meld)
    return kind !== undefined && kinds.includes(kind)
  })
  return matching.length === need ? matching[need - 1] : undefined
}

function lastKan(melds: readonly Meld[]): Meld | undefined {
  let last: Meld | undefined
  for (const meld of melds) {
    if (meld.kanOrder !== undefined && (last?.kanOrder ?? 0) < meld.kanOrder) last = meld
  }
  return last
}

/**
 * 책임지불(包)할 자리. 대삼원은 셋째 삼원패, 대사희는 넷째 풍패 울음을 준 사람,
 * 스깡쯔는 넷째 깡이 대명깡일 때 그 패를 준 사람. 해당 없으면 null.
 */
export function liableSeat(melds: readonly Meld[], yakuIds: readonly YakuId[]): Seat | null {
  if (yakuIds.includes('daisangen')) {
    const seat = feeder(confirmingMeld(melds, DRAGONS, DRAGONS.length))
    if (seat !== null) return seat
  }
  if (yakuIds.includes('daisuushii')) {
    const seat = feeder(confirmingMeld(melds, WINDS, WINDS.length))
    if (seat !== null) return seat
  }
  if (yakuIds.includes('suukantsu')) {
    const kan = lastKan(melds)
    if (kan?.type === 'minkan') return kan.calledFrom
  }
  return null
}
