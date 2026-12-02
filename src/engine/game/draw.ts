import type { Tile, TileKind } from '../tiles/tile'
import type { Wall } from '../tiles/wall'

/**
 * 왕패 배치: 앞 4장이 영상패, 그 뒤로 (도라 표시패, 뒷도라 표시패) 쌍이 이어진다.
 * 깡 도라가 늘면 다음 쌍을 연다.
 */
const RINSHAN_COUNT = 4
const INDICATOR_STRIDE = 2
const MAX_INDICATORS = 5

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

/**
 * 깡 뒤 영상패 한 장. 실제 탁자처럼 패산 끝 한 장이 왕패로 넘어가 왕패는 14장을 유지한다.
 * 넘어온 패를 영상패 자리 끝에 두는 것은 도라 표시패의 자리가 밀리지 않게 하려는 것이다.
 * 패산이 비었으면 깡 선택지를 낸 쪽이 틀린 것이므로 예외를 던진다.
 */
export function drawRinshan(wall: Wall): DrawResult {
  const [tile, ...restDead] = wall.dead
  const moved = wall.live[wall.live.length - 1]
  if (tile === undefined || moved === undefined) throw new Error('패산이나 왕패가 비었는데 영상패를 가져오려 했습니다')
  const dead = [...restDead.slice(0, RINSHAN_COUNT - 1), moved, ...restDead.slice(RINSHAN_COUNT - 1)]
  return { tile, wall: { ...wall, live: wall.live.slice(0, -1), dead } }
}

/** 깡도라 표시패 한 장을 더 연다. 한 국 최대 4깡이므로 표시패는 5장을 넘지 않는다. */
export function flipKanDora(wall: Wall): Wall {
  if (wall.doraIndicatorCount >= MAX_INDICATORS) throw new Error('도라 표시패를 5장보다 많이 열 수 없습니다')
  return { ...wall, doraIndicatorCount: wall.doraIndicatorCount + 1 }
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
