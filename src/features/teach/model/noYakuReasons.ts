import type { PlayerView } from '../../../engine/game/view'
import type { RuleSet } from '../../../engine/rules/ruleset'
import { isYaochu, type Tile, type TileKind } from '../../../engine/tiles/tile'
import { isOpen, ownMelds } from './handState'
import type { NoYakuReason } from './types'

function yaochuKinds(view: PlayerView, closedWithWin: readonly Tile[]): TileKind[] {
  const tiles = [...closedWithWin, ...ownMelds(view).flatMap((meld) => meld.tiles)]
  return [...new Set(tiles.map((tile) => tile.kind).filter(isYaochu))].sort((a, b) => a - b)
}

/**
 * 역이 하나도 없다는 것이 엔진으로 확인된 화료 모양에서, 초보가 먼저 떠올리는 역(리치·멘젠쯔모·핑후·
 * 탕야오·역패)이 각각 왜 안 되는지. 드문 역은 늘어놓지 않는다 — 설명이 길어지면 읽지 않는다.
 */
export function noYakuReasons(view: PlayerView, rules: RuleSet, closedWithWin: readonly Tile[], isTsumo: boolean): NoYakuReason[] {
  const open = isOpen(view)
  const reasons: NoYakuReason[] = []
  if (open) reasons.push({ type: 'openHand' })
  else {
    if (view.riichi[view.seat] === 'none') reasons.push({ type: 'noRiichi' })
    if (!isTsumo) reasons.push({ type: 'ronNotTsumo' })
    reasons.push({ type: 'notPinfu' })
  }
  const yaochu = yaochuKinds(view, closedWithWin)
  if (yaochu.length > 0) reasons.push({ type: 'yaochuBlocksTanyao', kinds: yaochu })
  else if (open && !rules.kuitan) reasons.push({ type: 'kuitanOff' })
  reasons.push({ type: 'noYakuhai' })
  return reasons
}
