import type { Counts } from '../hand/counts'
import { decomposeStandard, isChiitoi, isKokushi, type Block, type Decomposition } from '../hand/decompose'
import type { TileKind } from '../tiles/tile'
import type { WinShape } from '../yaku/context'

const SHUNTSU_LENGTH = 3

function blockHolds(block: Block, winTile: TileKind): boolean {
  if (block.type === 'koutsu') return block.first === winTile
  return winTile >= block.first && winTile < block.first + SHUNTSU_LENGTH
}

/** 같은 모양의 몸통이 둘이면(이페코 등) 어느 쪽에 넣어도 결과가 같으므로 처음 것만 본다. */
function isFirstOfItsShape(blocks: readonly Block[], index: number): boolean {
  const block = blocks[index]
  return blocks.findIndex((other) => other.type === block?.type && other.first === block?.first) === index
}

function standardShapes(decomposition: Decomposition, winTile: TileKind): WinShape[] {
  const shapes: WinShape[] = []
  if (decomposition.pair === winTile) {
    shapes.push({ kind: 'standard', decomposition, winBlockIndex: 'pair' })
  }
  decomposition.blocks.forEach((block, index) => {
    if (!blockHolds(block, winTile) || !isFirstOfItsShape(decomposition.blocks, index)) return
    shapes.push({ kind: 'standard', decomposition, winBlockIndex: index })
  })
  return shapes
}

/**
 * 화료형을 읽는 모든 방법. 표준형은 분해 × 화료패가 들어갈 수 있는 자리(머리·몸통)마다 하나씩,
 * 울음이 없으면 치또이·국사무쌍도 더한다. 슌쯔 안에서 화료패의 위치는 kind 로 정해지므로
 * 몸통을 고르면 대기 모양(양면·간짱·변짱)이 하나로 정해진다.
 */
export function enumerateShapes(closedCounts: Counts, winTile: TileKind, meldCount: number): WinShape[] {
  const shapes = decomposeStandard(closedCounts).flatMap((decomposition) => standardShapes(decomposition, winTile))
  if (meldCount > 0) return shapes
  if (isChiitoi(closedCounts)) shapes.push({ kind: 'chiitoi' })
  if (isKokushi(closedCounts)) shapes.push({ kind: 'kokushi' })
  return shapes
}
