import { toCounts } from '../../../engine/hand/counts'
import { decomposeStandard, type Block } from '../../../engine/hand/decompose'
import type { Tile, TileKind } from '../../../engine/tiles/tile'
import type { YakuId } from '../../../engine/yaku/types'
import type { WinningHand } from './revealedHand'

export interface HandGroup {
  key: string
  /** whole 은 국사무쌍처럼 몸통·머리로 나뉘지 않는 손. */
  role: 'set' | 'pair' | 'whole'
  tiles: Tile[]
}

const SHUNTSU = [0, 1, 2]
const KOUTSU = [0, 0, 0]

function blockKinds(block: Block): TileKind[] {
  return (block.type === 'shuntsu' ? SHUNTSU : KOUTSU).map((offset) => block.first + offset)
}

/** 화료패는 가장 나중에 집어 같은 kind 의 다른 패보다 뒤 묶음에 들어가게 한다. 어느 묶음이든 같은 kind 라 뜻은 같다. */
function taker(hand: WinningHand): (kind: TileKind) => Tile {
  const pool = [...hand.closed, hand.winTile]
  return (kind) => {
    const index = pool.findIndex((tile) => tile.kind === kind)
    const [tile] = index < 0 ? [] : pool.splice(index, 1)
    if (tile === undefined) throw new Error(`화료한 손에 ${kind} 가 모자랍니다`)
    return tile
  }
}

function groupOf(role: HandGroup['role'], tiles: Tile[]): HandGroup {
  return { key: `${role}-${tiles.map((tile) => tile.id).join('-')}`, role, tiles }
}

/**
 * 화료한 닫힌 손을 몸통과 머리로 나눈다. 치또이쯔면 쌍 일곱, 국사무쌍이면 한 묶음.
 * 여러 분해가 있으면 첫 분해를 보여 준다 — 점수는 엔진이 가장 높은 해석으로 이미 매겼고, 여기선 모양을 보이는 것뿐이다.
 */
export function winGroups(hand: WinningHand, yaku: readonly YakuId[]): HandGroup[] {
  const all = [...hand.closed, hand.winTile]
  const take = taker(hand)
  if (yaku.includes('kokushi')) return [groupOf('whole', [...all].sort((a, b) => a.kind - b.kind))]
  if (yaku.includes('chiitoitsu')) {
    const kinds = [...new Set(all.map((tile) => tile.kind))].sort((a, b) => a - b)
    return kinds.map((kind) => groupOf('pair', [take(kind), take(kind)]))
  }
  const decomposition = decomposeStandard(toCounts(all.map((tile) => tile.kind)))[0]
  if (decomposition === undefined) return [groupOf('whole', all)]
  const sets = decomposition.blocks.map((block) => groupOf('set', blockKinds(block).map(take)))
  return [...sets, groupOf('pair', [take(decomposition.pair), take(decomposition.pair)])]
}
