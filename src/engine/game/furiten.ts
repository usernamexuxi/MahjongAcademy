import { COPIES_PER_KIND, countAt, toCounts, type Counts } from '../hand/counts'
import { shanten } from '../hand/shanten'
import { waits } from '../hand/waits'
import type { Tile, TileKind } from '../tiles/tile'
import type { Meld, PlayerState, RoundState, Seat } from './types'

/** 손과 자기 울음에 든 kind 별 장수. 넉 장을 다 쓴 kind 는 대기패로 나올 수 없다. */
function usedCounts(hand: readonly Tile[], melds: readonly Meld[]): Counts {
  return toCounts([...hand, ...melds.flatMap((meld) => meld.tiles)].map((tile) => tile.kind))
}

/**
 * 한 장 기다리는 손(13 − 3×울음 장)의 대기 kind. 손과 자기 울음이 넉 장을 모두 쓴 kind 는
 * 나올 수 없어 빠진다(예: 백 퐁 + 백 단기는 대기 없음 = 노텐). 후리텐 판정은 역 유무와 상관없이 이 목록을 쓴다.
 */
export function waitKindsOf(hand: readonly Tile[], melds: readonly Meld[]): TileKind[] {
  const counts = toCounts(hand.map((tile) => tile.kind))
  // 대기 계산은 샹텐을 34번 돌려 무겁다. 손이 바뀔 때마다(타패·리치 후보 검사) 부르므로 노텐 손은 샹텐 한 번으로 거른다.
  if (shanten(counts, melds.length).min !== 0) return []
  const used = usedCounts(hand, melds)
  return waits(counts, melds.length).filter((kind) => countAt(used, kind) < COPIES_PER_KIND)
}

/** waitKindsOf(...).length > 0 과 같지만, 넉 장을 다 쓴 kind 가 없으면 무거운 대기 계산을 건너뛴다. */
export function hasRealWait(hand: readonly Tile[], melds: readonly Meld[]): boolean {
  const counts = toCounts(hand.map((tile) => tile.kind))
  if (shanten(counts, melds.length).min !== 0) return false
  if (usedCounts(hand, melds).every((count) => count < COPIES_PER_KIND)) return true
  return waitKindsOf(hand, melds).length > 0
}

/** 실제로 나올 수 있는 대기패가 하나라도 있어야 텐파이다(형식 텐파이 제외). 13(− 3×울음)장일 때만 뜻이 있다. */
export function isTenpai(player: PlayerState): boolean {
  return player.waits.length > 0
}

/** 울림당한 버림패도 자기가 버린 패이므로 센다. */
function hasDiscardedWait(player: PlayerState, waitKinds: readonly TileKind[]): boolean {
  return player.pond.some((entry) => waitKinds.includes(entry.tile.kind))
}

/** 자기 타패 직후: 손이 바뀌었으니 대기와 영구 후리텐을 다시 구하고, 동순 후리텐은 풀린다. */
export function furitenAfterOwnDiscard(player: PlayerState): PlayerState {
  const waitKinds = waitKindsOf(player.hand, player.melds)
  return {
    ...player,
    waits: waitKinds,
    furiten: { ...player.furiten, permanent: hasDiscardedWait(player, waitKinds), temporary: false },
  }
}

/** 남의 타패가 론되지 않고 지나갔을 때. 대기패였다면 역이 없어 론을 못 했어도 후리텐이 된다. */
export function furitenAfterPassedTile(player: PlayerState, kind: TileKind): PlayerState {
  if (!player.waits.includes(kind)) return player
  return {
    ...player,
    furiten: { ...player.furiten, temporary: true, riichi: player.furiten.riichi || player.riichi !== 'none' },
  }
}

/** 후리텐은 론만 막는다. 쯔모 화료는 후리텐이어도 된다. */
export function isFuriten(state: RoundState, seat: Seat): boolean {
  const { permanent, temporary, riichi } = state.players[seat].furiten
  return permanent || temporary || riichi
}
