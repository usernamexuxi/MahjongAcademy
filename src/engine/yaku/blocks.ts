import type { Meld } from '../game/types'
import type { TileKind } from '../tiles/tile'
import { type WinContext } from './context'

/** 닫힌 분해와 울음을 한 목록으로 합친 몸통. 깡쯔는 커쯔이면서 quad 다. */
export interface SetBlock {
  type: 'shuntsu' | 'koutsu'
  first: TileKind
  /** 남의 패 없이 완성된 커쯔·깡쯔. 론으로 완성한 닫힌 커쯔는 밍커라 false 다. */
  concealed: boolean
  quad: boolean
}

function meldToBlock(meld: Meld): SetBlock {
  const first = Math.min(...meld.tiles.map((tile) => tile.kind))
  if (meld.type === 'chi') return { type: 'shuntsu', first, concealed: false, quad: false }
  return { type: 'koutsu', first, concealed: meld.type === 'ankan', quad: meld.type !== 'pon' }
}

/** 표준 모양이 아니면 몸통 개념이 없으므로 null 이다. */
export function setBlocks(ctx: WinContext): SetBlock[] | null {
  if (ctx.shape.kind !== 'standard') return null
  const { decomposition, winBlockIndex } = ctx.shape
  const closed = decomposition.blocks.map((block, index): SetBlock => ({
    type: block.type,
    first: block.first,
    concealed: block.type === 'koutsu' && !(!ctx.isTsumo && index === winBlockIndex),
    quad: false,
  }))
  return [...closed, ...ctx.melds.map(meldToBlock)]
}

/** 머리는 표준 모양에만 있다. */
export function pairKind(ctx: WinContext): TileKind | null {
  return ctx.shape.kind === 'standard' ? ctx.shape.decomposition.pair : null
}

/** 닫힌 손과 울음에 들어 있는 모든 패의 kind(중복 제거). */
export function distinctKinds(ctx: WinContext): TileKind[] {
  const kinds = new Set<TileKind>()
  ctx.closedCounts.forEach((count, kind) => {
    if (count > 0) kinds.add(kind)
  })
  for (const meld of ctx.melds) {
    for (const tile of meld.tiles) kinds.add(tile.kind)
  }
  return [...kinds]
}
