import type { Tile, TileKind } from '../tiles/tile'
import type { Wall } from '../tiles/wall'

/**
 * 왕패 배치: 앞 4장이 영상패, 그 뒤로 (도라 표시패, 뒷도라 표시패) 쌍이 이어진다.
 * 깡 도라가 늘면 다음 쌍을 연다(Task 8).
 */
const RINSHAN_COUNT = 4
const INDICATOR_STRIDE = 2

export interface DrawResult {
  tile: Tile
  wall: Wall
}

/** 패산 앞에서 한 장. 패산이 비었으면 엔진 흐름이 틀린 것이므로 예외를 던진다. */
export function drawFromLive(wall: Wall): DrawResult {
  const [tile, ...rest] = wall.live
  if (tile === undefined) throw new Error('패산이 비었는데 쯔모하려 했습니다')
  return { tile, wall: { ...wall, live: rest } }
}

function indicatorsAt(wall: Wall, offset: number): TileKind[] {
  const kinds: TileKind[] = []
  for (let i = 0; i < wall.doraIndicatorCount; i++) {
    const tile = wall.dead[RINSHAN_COUNT + i * INDICATOR_STRIDE + offset]
    if (tile === undefined) throw new Error(`왕패에 도라 표시패 자리가 없습니다: ${i}`)
    kinds.push(tile.kind)
  }
  return kinds
}

export function doraIndicators(wall: Wall): TileKind[] {
  return indicatorsAt(wall, 0)
}

export function uraIndicators(wall: Wall): TileKind[] {
  return indicatorsAt(wall, 1)
}
