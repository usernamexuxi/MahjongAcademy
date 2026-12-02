import type { Meld } from '../game/types'
import { doraOf, type Tile, type TileKind } from '../tiles/tile'

export interface DoraSource {
  closedTiles: readonly Tile[]
  melds: readonly Meld[]
  doraIndicators: readonly TileKind[]
  uraIndicators: readonly TileKind[]
  /** 뒷도라는 리치한 손에만 붙는다. */
  riichi: boolean
}

export interface DoraCount {
  dora: number
  uraDora: number
  redDora: number
}

function countMatches(tiles: readonly Tile[], indicators: readonly TileKind[]): number {
  let total = 0
  for (const indicator of indicators) {
    const dora = doraOf(indicator)
    total += tiles.filter((tile) => tile.kind === dora).length
  }
  return total
}

/** 닫힌 손과 울음(깡은 4장)을 모두 센다. 같은 표시패가 둘이면 두 번 센다. */
export function countDora(source: DoraSource): DoraCount {
  const tiles = [...source.closedTiles, ...source.melds.flatMap((meld) => meld.tiles)]
  return {
    dora: countMatches(tiles, source.doraIndicators),
    uraDora: source.riichi ? countMatches(tiles, source.uraIndicators) : 0,
    redDora: tiles.filter((tile) => tile.red).length,
  }
}
