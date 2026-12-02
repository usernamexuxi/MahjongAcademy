import { COPIES_PER_KIND, countAt, FIRST_HONOR, KIND_COUNT, KINDS_PER_SUIT, SUIT_FIRSTS, type Counts } from './counts'

/** table[m][p] = 몸통 m개 + 머리 p개(0·1)를 만들 때 더 필요한 최소 장수. 불가능하면 Infinity. */
type CostTable = number[][]

interface SuitState {
  started1: number
  started2: number
  blocks: number
  pairs: number
}

interface SuitStep {
  have: number
  canStart: boolean
  maxBlocks: number
}

const STARTABLE_LAST_INDEX = KINDS_PER_SUIT - 3
/** 진행 중 슌쯔 수·몸통 수는 각각 0~4 라 한 칸에 5가지 값이면 충분하다. */
const SLOT = COPIES_PER_KIND + 1
const STATE_COUNT = SLOT * SLOT * SLOT * 2

/**
 * 몸통 maxBlocks 개 + 머리 1개를 완성하는 데 더 필요한 최소 장수.
 * 몸통·탑쯔를 세는 공식(8 − 2×몸통 − 탑쯔 − 머리)은 손에 이미 4장 있는 패를 기다리는
 * 꼴(5장째)까지 텐파이로 세어 실제보다 작게 나온다. 학습용이라 틀린 샹텐을 보여 줄 수 없으므로
 * 「목표 완성형 중 손과의 차이가 가장 작은 것」을 kind 당 4장 제한까지 지켜 직접 구한다.
 */
export function standardDistance(counts: Counts, maxBlocks: number): number {
  let total = identityTable(maxBlocks)
  for (const first of SUIT_FIRSTS) {
    const suit = counts.slice(first, first + KINDS_PER_SUIT)
    total = combine(total, suitTable(suit, maxBlocks), maxBlocks)
  }
  for (let kind = FIRST_HONOR; kind < KIND_COUNT; kind++) {
    total = combine(total, honorTable(countAt(counts, kind), maxBlocks), maxBlocks)
  }
  return cell(total, maxBlocks, 1)
}

function emptyTable(maxBlocks: number): CostTable {
  return Array.from({ length: maxBlocks + 1 }, () => [Infinity, Infinity])
}

function identityTable(maxBlocks: number): CostTable {
  const table = emptyTable(maxBlocks)
  setMin(table, 0, 0, 0)
  return table
}

function cell(table: CostTable, blocks: number, pairs: number): number {
  const value = table[blocks]?.[pairs]
  if (value === undefined) throw new Error(`표 범위 밖입니다: ${blocks}, ${pairs}`)
  return value
}

function setMin(table: CostTable, blocks: number, pairs: number, cost: number): void {
  const row = table[blocks]
  if (row === undefined || pairs > 1) throw new Error(`표 범위 밖입니다: ${blocks}, ${pairs}`)
  row[pairs] = Math.min(cell(table, blocks, pairs), cost)
}

function entriesOf(table: CostTable): [number, number, number][] {
  return table.flatMap((row, blocks) =>
    row.flatMap((cost, pairs): [number, number, number][] => (cost < Infinity ? [[blocks, pairs, cost]] : [])),
  )
}

function combine(left: CostTable, right: CostTable, maxBlocks: number): CostTable {
  const result = emptyTable(maxBlocks)
  const rightEntries = entriesOf(right)
  for (const [lb, lp, lc] of entriesOf(left)) {
    for (const [rb, rp, rc] of rightEntries) {
      if (lb + rb <= maxBlocks && lp + rp <= 1) setMin(result, lb + rb, lp + rp, lc + rc)
    }
  }
  return result
}

function honorTable(have: number, maxBlocks: number): CostTable {
  const table = identityTable(maxBlocks)
  if (maxBlocks >= 1) setMin(table, 1, 0, Math.max(0, 3 - have))
  setMin(table, 0, 1, Math.max(0, 2 - have))
  return table
}

/** 수패 한 무늬를 1부터 9까지 훑는 DP. 상태는 바로 앞 두 칸에서 시작해 아직 끝나지 않은 슌쯔 수다. */
function suitTable(suit: readonly number[], maxBlocks: number): CostTable {
  let layer = new Array<number>(STATE_COUNT).fill(Infinity)
  layer[0] = 0
  suit.forEach((have, index) => {
    const step: SuitStep = { have, canStart: index <= STARTABLE_LAST_INDEX, maxBlocks }
    const next = new Array<number>(STATE_COUNT).fill(Infinity)
    layer.forEach((cost, state) => {
      if (cost < Infinity) relaxFrom(decode(state), cost, step, next)
    })
    layer = next
  })
  const table = emptyTable(maxBlocks)
  layer.forEach((cost, state) => {
    if (cost < Infinity) setMin(table, decode(state).blocks, decode(state).pairs, cost)
  })
  return table
}

const KOUTSU_PAIR_OPTIONS = [
  [0, 0],
  [1, 0],
  [0, 1],
] as const

function relaxFrom(state: SuitState, cost: number, step: SuitStep, next: number[]): void {
  const carried = state.started1 + state.started2
  const maxNew = step.canStart ? COPIES_PER_KIND - carried : 0
  for (let shuntsu = 0; shuntsu <= maxNew; shuntsu++) {
    for (const [koutsu, pair] of KOUTSU_PAIR_OPTIONS) {
      const used = carried + shuntsu + 3 * koutsu + 2 * pair
      const blocks = state.blocks + shuntsu + koutsu
      const pairs = state.pairs + pair
      if (used > COPIES_PER_KIND || blocks > step.maxBlocks || pairs > 1) continue
      const target = encode({ started1: shuntsu, started2: state.started1, blocks, pairs })
      const candidate = cost + Math.max(0, used - step.have)
      if (candidate < valueAt(next, target)) next[target] = candidate
    }
  }
}

function encode(state: SuitState): number {
  return ((state.started1 * SLOT + state.started2) * SLOT + state.blocks) * 2 + state.pairs
}

function decode(state: number): SuitState {
  const pairs = state % 2
  const blocks = Math.floor(state / 2) % SLOT
  const started2 = Math.floor(state / (2 * SLOT)) % SLOT
  const started1 = Math.floor(state / (2 * SLOT * SLOT))
  return { started1, started2, blocks, pairs }
}

function valueAt(values: readonly number[], index: number): number {
  const value = values[index]
  if (value === undefined) throw new Error(`상태 범위 밖입니다: ${index}`)
  return value
}
