import type { PlayerView } from '../../../engine/game/view'
import { waitKindsOf } from '../../../engine/game/furiten'
import type { RuleSet } from '../../../engine/rules/ruleset'
import type { Tile } from '../../../engine/tiles/tile'
import { handBeforeDraw, isCompleteShape, isOpen, isWaitingSize, ownMelds, scoreFromView } from './handState'
import { noYakuReasons } from './noYakuReasons'
import type { FuritenCause, TeachNote } from './types'

/** 방금 쯔모한 패로 모양은 완성인데 쯔모 버튼이 없다 → 역이 없다(후리텐은 쯔모를 막지 않는다). */
export function cantTsumoNotes(view: PlayerView, rules: RuleSet): TeachNote[] {
  const drawn = view.drawn
  const melds = ownMelds(view).length
  if (drawn === null || !isCompleteShape(view.hand, melds)) return []
  if (view.legal.some((action) => action.type === 'tsumo')) return []
  // 엔진이 모르는 사정(영상개화 등)으로 뷰 계산에는 역이 있으면 단정하지 않는다.
  if (scoreFromView(view, rules, { closed: view.hand, winTile: drawn, isTsumo: true }) !== null) return []
  const reasons = noYakuReasons(view, rules, view.hand, true)
  return [{ type: 'noYaku', tile: drawn.kind, by: 'tsumo', open: isOpen(view), reasons }]
}

function furitenCause(view: PlayerView, before: readonly Tile[]): FuritenCause {
  const waits = waitKindsOf(before, ownMelds(view))
  const discarded = [...new Set(view.ponds[view.seat].map((entry) => entry.tile.kind))].filter((kind) => waits.includes(kind))
  if (discarded.length > 0) return { type: 'discarded', kinds: discarded.sort((a, b) => a - b) }
  return view.riichi[view.seat] === 'none' ? { type: 'passed' } : { type: 'riichi' }
}

/**
 * 남이 버린 패로 모양이 완성되는데 론 버튼이 없을 때의 이유. 역이 없으면 그것을, 역이 있는데도 막혔으면 후리텐을 알린다.
 * view 는 그 타패 직후의 것이다(상가의 타패면 이미 내가 쯔모했을 수 있어 쯔모 패를 빼고 본다).
 */
export function cantRonNotes(view: PlayerView, rules: RuleSet, tile: Tile): TeachNote[] {
  const before = handBeforeDraw(view)
  const melds = ownMelds(view).length
  if (!isWaitingSize(before, melds)) return []
  const closed = [...before, tile]
  if (!isCompleteShape(closed, melds)) return []
  if (view.callTarget?.tile.id === tile.id && view.legal.some((action) => action.type === 'ron')) return []
  const score = scoreFromView(view, rules, { closed, winTile: tile, isTsumo: false })
  if (score === null) {
    const reasons = noYakuReasons(view, rules, closed, false)
    return [{ type: 'noYaku', tile: tile.kind, by: 'ron', open: isOpen(view), reasons }]
  }
  return [{ type: 'furiten', tile: tile.kind, cause: furitenCause(view, before) }]
}
