import { shantenOf, visibleCounts } from '../../../ai/eval'
import type { PlayerView } from '../../../engine/game/view'
import { toCounts } from '../../../engine/hand/counts'
import { ukeire } from '../../../engine/hand/waits'
import type { Tile } from '../../../engine/tiles/tile'
import type { CoachAdvice } from '../../teach'
import type { DiscardOutlook } from './reviewTypes'

/** 그 패를 버린 뒤의 손. 코치와 같은 잣대(보이는 패를 뺀 유효패)로 재야 둘을 나란히 비교할 수 있다. */
export function outlookAfter(view: PlayerView, tile: Tile): DiscardOutlook {
  const meldCount = view.melds[view.seat].length
  const rest = view.hand.filter((other) => other.id !== tile.id)
  const entries = ukeire(toCounts(rest.map((other) => other.kind)), meldCount, visibleCounts(view))
  return {
    kind: tile.kind,
    shanten: shantenOf(rest, meldCount),
    incoming: entries.reduce((sum, entry) => sum + entry.remaining, 0),
  }
}

export function adviceOutlook(advice: CoachAdvice): DiscardOutlook {
  return {
    kind: advice.kind,
    shanten: advice.shanten,
    incoming: advice.incoming.reduce((sum, entry) => sum + entry.remaining, 0),
  }
}
