import { canStartShuntsu, KIND_COUNT } from '../../../engine/hand/counts'
import type { Tile, TileKind } from '../../../engine/tiles/tile'

export interface HandGroup {
  key: string
  /** rest 는 아직 몸통·머리가 되지 않은 패. */
  role: 'set' | 'pair' | 'rest'
  tiles: Tile[]
}

type Block = { role: 'set' | 'pair'; kinds: TileKind[] }

interface Plan {
  blocks: Block[]
  sets: number
  pairs: number
}

const EMPTY: Plan = { blocks: [], sets: 0, pairs: 0 }

function better(a: Plan, b: Plan): boolean {
  return a.sets !== b.sets ? a.sets > b.sets : a.pairs > b.pairs
}

function nextKind(counts: readonly number[], from: TileKind): TileKind | null {
  for (let kind = from; kind < KIND_COUNT; kind++) if ((counts[kind] ?? 0) > 0) return kind
  return null
}

function take(counts: number[], kinds: readonly TileKind[], sign: number): void {
  for (const kind of kinds) counts[kind] = (counts[kind] ?? 0) + sign
}

function candidates(counts: readonly number[], kind: TileKind, hasPair: boolean): (Block | null)[] {
  const count = counts[kind] ?? 0
  const options: (Block | null)[] = []
  if (count >= 3) options.push({ role: 'set', kinds: [kind, kind, kind] })
  if (canStartShuntsu(kind) && (counts[kind + 1] ?? 0) > 0 && (counts[kind + 2] ?? 0) > 0) {
    options.push({ role: 'set', kinds: [kind, kind + 1, kind + 2] })
  }
  if (!hasPair && count >= 2) options.push({ role: 'pair', kinds: [kind, kind] })
  // null: 이 kind 한 장을 남는 패로 두고 넘어간다.
  options.push(null)
  return options
}

/** 가장 작은 kind 부터 커쯔 → 슌쯔 → 머리 → 남김 순서로 깊이 우선 탐색하고, 같은 점수면 먼저 찾은 것을 쓴다(늘 같은 결과). */
function search(counts: number[], from: TileKind, hasPair: boolean): Plan {
  const kind = nextKind(counts, from)
  if (kind === null) return EMPTY
  let best: Plan | null = null
  for (const block of candidates(counts, kind, hasPair)) {
    const kinds = block?.kinds ?? [kind]
    take(counts, kinds, -1)
    const rest = search(counts, kind, hasPair || block?.role === 'pair')
    take(counts, kinds, 1)
    const plan: Plan =
      block === null
        ? rest
        : {
            blocks: [block, ...rest.blocks],
            sets: rest.sets + (block.role === 'set' ? 1 : 0),
            pairs: rest.pairs + (block.role === 'pair' ? 1 : 0),
          }
    if (best === null || better(plan, best)) best = plan
  }
  return best ?? EMPTY
}

/**
 * 닫힌 손을 보기 좋게 묶는다: 몸통(슌쯔·커쯔)이 가장 많고 그다음 머리가 있는 나눔. 머리는 하나만 —
 * 화료 모양의 머리는 하나라 쌍이 둘이면 하나는 남는 패로 둔다. 화면 표시용일 뿐 판정에는 쓰지 않는다.
 */
export function groupHand(tiles: readonly Tile[]): HandGroup[] {
  const counts = new Array<number>(KIND_COUNT).fill(0)
  for (const tile of tiles) counts[tile.kind] = (counts[tile.kind] ?? 0) + 1
  const plan = search(counts, 0, false)
  const pool = [...tiles].sort((a, b) => a.kind - b.kind || a.id - b.id)
  const pick = (kind: TileKind): Tile => {
    const index = pool.findIndex((tile) => tile.kind === kind)
    const [tile] = pool.splice(index, 1)
    if (tile === undefined) throw new Error(`손에 ${kind} 가 모자랍니다`)
    return tile
  }
  const ordered = [...plan.blocks.filter((block) => block.role === 'set'), ...plan.blocks.filter((block) => block.role === 'pair')]
  const groups: HandGroup[] = ordered.map((block) => {
    const picked = block.kinds.map(pick)
    return { key: `${block.role}-${picked.map((tile) => tile.id).join('-')}`, role: block.role, tiles: picked }
  })
  return pool.length === 0 ? groups : [...groups, { key: `rest-${pool.map((tile) => tile.id).join('-')}`, role: 'rest', tiles: pool }]
}
