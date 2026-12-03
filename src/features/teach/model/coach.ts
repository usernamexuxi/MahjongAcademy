import { bestDiscardKinds, visibleCounts } from '../../../ai/eval'
import type { PlayerView } from '../../../engine/game/view'
import { toCounts } from '../../../engine/hand/counts'
import { ukeire, type UkeireEntry } from '../../../engine/hand/waits'
import { isHonor, isYaochu, suitOf, type Tile, type TileKind } from '../../../engine/tiles/tile'
import { groupHand } from '../../../shared/lib/handGroups'
import { ownMelds, shantenOf } from './handState'

export type CoachReason = 'isolatedHonor' | 'isolated' | 'tanyao' | 'efficiency'

export interface CoachAdvice {
  tileId: number
  kind: TileKind
  /** 같은 효율로 버려도 되는 kind 전부. 사람이 이 중 하나를 버리면 「추천과 다르다」고 하지 않는다. */
  equallyGood: TileKind[]
  reason: CoachReason
  /** 추천대로 버린 뒤의 손. */
  sets: number
  pairs: number
  shanten: number
  incoming: UkeireEntry[]
}

const NEAR = 2
/** 탕야오를 노릴 만하다고 보는, 버린 뒤 남는 요구패 장수. */
const TANYAO_SLACK = 1

function isIsolated(hand: readonly Tile[], tile: Tile): boolean {
  return !hand.some(
    (other) =>
      other.id !== tile.id &&
      (other.kind === tile.kind ||
        (!isHonor(tile.kind) && suitOf(other.kind) === suitOf(tile.kind) && Math.abs(other.kind - tile.kind) <= NEAR)),
  )
}

function tanyaoOpens(view: PlayerView, rest: readonly Tile[], kind: TileKind): boolean {
  if (!isYaochu(kind)) return false
  const meldYaochu = ownMelds(view).some((meld) => meld.tiles.some((tile) => isYaochu(tile.kind)))
  return !meldYaochu && rest.filter((tile) => isYaochu(tile.kind)).length <= TANYAO_SLACK
}

function reasonOf(view: PlayerView, tile: Tile, rest: readonly Tile[]): CoachReason {
  if (isIsolated(view.hand, tile)) return isHonor(tile.kind) ? 'isolatedHonor' : 'isolated'
  return tanyaoOpens(view, rest, tile.kind) ? 'tanyao' : 'efficiency'
}

/** 같은 효율이면 쓸모없는 패부터: 외톨이 자패 → 외톨이 수패 → 요구패 → kind 가 작은 것(늘 같은 결과). */
function rank(view: PlayerView, kind: TileKind): number {
  const tile = view.hand.find((candidate) => candidate.kind === kind)
  if (tile === undefined) return Number.MAX_SAFE_INTEGER
  const isolated = isIsolated(view.hand, tile)
  const tier = isolated && isHonor(kind) ? 0 : isolated ? 1 : isYaochu(kind) ? 2 : 3
  return tier * 100 + kind
}

function discardableKinds(view: PlayerView): TileKind[] {
  const ids = new Set(view.legal.flatMap((action) => (action.type === 'discard' && !action.riichi ? [action.tileId] : [])))
  return [...new Set(view.hand.filter((tile) => ids.has(tile.id)).map((tile) => tile.kind))]
}

/**
 * 내 타패 차례의 코치: 보통 AI 와 같은 기준(샹텐 → 유효패 장수)으로 버릴 패를 하나 권하고, 사실에서 고른 이유와
 * 버린 뒤의 손 상태(몸통·머리·샹텐)·들어오면 좋은 패를 함께 준다. 리치 중이거나 버릴 차례가 아니거나
 * 쯔모로 화료할 수 있으면 null — 그때 버릴 패를 권하면 초보가 이긴 손을 버린다.
 */
export function coachAdvice(view: PlayerView): CoachAdvice | null {
  if (view.riichi[view.seat] !== 'none') return null
  if (view.legal.some((action) => action.type === 'tsumo')) return null
  const kinds = discardableKinds(view)
  if (kinds.length === 0) return null
  const best = bestDiscardKinds(view, kinds).sort((a, b) => rank(view, a) - rank(view, b))
  const kind = best[0]
  // 같은 kind 면 빨간 5가 아닌 쪽을 권한다(빨간 5는 점수가 오른다).
  const candidates = view.hand.filter((tile) => tile.kind === kind)
  const tile = candidates.find((candidate) => !candidate.red) ?? candidates[0]
  if (kind === undefined || tile === undefined) return null
  const rest = view.hand.filter((other) => other.id !== tile.id)
  const meldCount = ownMelds(view).length
  const groups = groupHand(rest)
  return {
    tileId: tile.id,
    kind,
    equallyGood: best,
    reason: reasonOf(view, tile, rest),
    sets: groups.filter((group) => group.role === 'set').length + meldCount,
    pairs: groups.filter((group) => group.role === 'pair').length,
    shanten: shantenOf(rest, meldCount),
    incoming: ukeire(toCounts(rest.map((other) => other.kind)), meldCount, visibleCounts(view)),
  }
}
