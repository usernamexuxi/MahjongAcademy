import type { Meld, Seat } from '../engine/game/types'
import type { PlayerView } from '../engine/game/view'
import { toCounts, type Counts } from '../engine/hand/counts'
import { shanten } from '../engine/hand/shanten'
import { ukeire } from '../engine/hand/waits'
import type { Tile, TileKind } from '../engine/tiles/tile'

const SEATS: readonly Seat[] = [0, 1, 2, 3]
const DRAGONS: readonly TileKind[] = [31, 32, 33]
const TRIPLET_MELDS: readonly Meld['type'][] = ['pon', 'minkan', 'ankan', 'kakan']

export function shantenOf(tiles: readonly Tile[], meldCount: number): number {
  return shanten(toCounts(tiles.map((tile) => tile.kind)), meldCount).min
}

/** 자기 손 밖에서 보이는 패: 버림패(울려 간 것은 울음 쪽에서 센다)·모든 울음·도라 표시패. */
export function visibleCounts(view: PlayerView): Counts {
  const kinds: TileKind[] = [...view.doraIndicators]
  for (const seat of SEATS) {
    for (const entry of view.ponds[seat]) if (!entry.called) kinds.push(entry.tile.kind)
    for (const meld of view.melds[seat]) kinds.push(...meld.tiles.map((tile) => tile.kind))
  }
  return toCounts(kinds)
}

function withoutOneOf(tiles: readonly Tile[], kind: TileKind): Tile[] {
  const index = tiles.findIndex((tile) => tile.kind === kind)
  return index < 0 ? [...tiles] : [...tiles.slice(0, index), ...tiles.slice(index + 1)]
}

function ukeireCount(tiles: readonly Tile[], meldCount: number, visible: Counts): number {
  const counts = toCounts(tiles.map((tile) => tile.kind))
  return ukeire(counts, meldCount, visible).reduce((sum, entry) => sum + entry.remaining, 0)
}

/** kind 한 장을 버린 뒤 남는 유효패 장수(보이는 패를 뺀). 텐파이면 대기패 장수다. */
export function ukeireAfter(view: PlayerView, kind: TileKind): number {
  return ukeireCount(withoutOneOf(view.hand, kind), view.melds[view.seat].length, visibleCounts(view))
}

/**
 * 후보 kind 중 버린 뒤 샹텐이 가장 낮고, 그중 유효패 장수가 가장 많은 kind 들(동점이면 여럿).
 * 유효패는 한 번에 수 ms 라 샹텐으로 먼저 거른 뒤에만 구한다.
 */
export function bestDiscardKinds(view: PlayerView, kinds: readonly TileKind[]): TileKind[] {
  const meldCount = view.melds[view.seat].length
  const scored = kinds.map((kind) => ({ kind, rest: withoutOneOf(view.hand, kind) }))
  const shantens = scored.map((entry) => shantenOf(entry.rest, meldCount))
  const minShanten = Math.min(...shantens)
  const lowest = scored.filter((_, index) => shantens[index] === minShanten)
  const visible = visibleCounts(view)
  const counts = lowest.map((entry) => ukeireCount(entry.rest, meldCount, visible))
  const maxCount = Math.max(...counts)
  return lowest.filter((_, index) => counts[index] === maxCount).map((entry) => entry.kind)
}

export function yakuhaiKinds(view: PlayerView): Set<TileKind> {
  return new Set([...DRAGONS, view.seatWind, view.roundWind])
}

/** 이미 역패 커쯔(퐁·깡)를 울음으로 갖고 있어 화료하면 역이 반드시 있다. */
export function hasYakuhaiMeld(view: PlayerView): boolean {
  const yakuhai = yakuhaiKinds(view)
  return view.melds[view.seat].some((meld) => {
    const kind = meld.tiles[0]?.kind
    return TRIPLET_MELDS.includes(meld.type) && kind !== undefined && yakuhai.has(kind)
  })
}

export function riichiOpponents(view: PlayerView): Seat[] {
  return SEATS.filter((seat) => seat !== view.seat && view.riichi[seat] !== 'none')
}

/**
 * 리치한 상대에게 안전한(그 상대가 이미 버린, 현물) 후보 kind. 상대가 여럿이면 가장 많은 상대에게
 * 안전한 것만 남긴다. 현물이 하나도 없으면 빈 배열.
 */
export function safestKinds(view: PlayerView, kinds: readonly TileKind[]): TileKind[] {
  const opponents = riichiOpponents(view)
  const safeCount = (kind: TileKind) =>
    opponents.filter((seat) => view.ponds[seat].some((entry) => entry.tile.kind === kind)).length
  const best = Math.max(0, ...kinds.map(safeCount))
  return best === 0 ? [] : kinds.filter((kind) => safeCount(kind) === best)
}
