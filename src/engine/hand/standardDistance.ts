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
    total = combine(total, cachedSuitTable(suit, maxBlocks), maxBlocks)
  }
  for (let kind = FIRST_HONOR; kind < KIND_COUNT; kind++) {
    total = combine(total, cachedHonorTable(countAt(counts, kind), maxBlocks), maxBlocks)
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

function combine(left: CostTable, right: CostTable, maxBlocks: number): CostTable {
  // AI 가 결정마다 수백 번 부르므로 칸 목록 배열을 만들지 않고 표를 바로 훑는다.
  const result = emptyTable(maxBlocks)
  for (let lb = 0; lb <= maxBlocks; lb++) {
    for (let lp = 0; lp <= 1; lp++) {
      const lc = cell(left, lb, lp)
      if (lc === Infinity) continue
      combineInto(result, right, { blocks: lb, pairs: lp, cost: lc, maxBlocks })
    }
  }
  return result
}

interface LeftCell {
  blocks: number
  pairs: number
  cost: number
  maxBlocks: number
}

function combineInto(result: CostTable, right: CostTable, left: LeftCell): void {
  for (let rb = 0; rb + left.blocks <= left.maxBlocks; rb++) {
    for (let rp = 0; rp + left.pairs <= 1; rp++) {
      const rc = cell(right, rb, rp)
      if (rc < Infinity) setMin(result, left.blocks + rb, left.pairs + rp, left.cost + rc)
    }
  }
}

/** 자패 표는 (장수 0~4) × (maxBlocks 0~4) 25가지뿐이라 상한 없이 담아 둔다. */
const honorTableCache = new Map<string, CostTable>()

function cachedHonorTable(have: number, maxBlocks: number): CostTable {
  const key = `${have}/${maxBlocks}`
  const cached = honorTableCache.get(key)
  if (cached !== undefined) return cached
  const table = honorTable(have, maxBlocks)
  honorTableCache.set(key, table)
  return table
}

function honorTable(have: number, maxBlocks: number): CostTable {
  const table = identityTable(maxBlocks)
  if (maxBlocks >= 1) setMin(table, 1, 0, Math.max(0, 3 - have))
  setMin(table, 0, 1, Math.max(0, 2 - have))
  return table
}

/**
 * 무늬 하나의 DP 결과는 그 무늬 9칸의 장수와 maxBlocks 로만 정해지는데, AI 가 타패마다 후보 × 34 kind 의
 * 샹텐을 구하면 같은 무늬 꼴이 수없이 되풀이된다. 캐시 없이는 보통 AI 반장전 한 판이 약 19초였다.
 * 표는 combine 이 읽기만 하므로 같은 객체를 나눠 써도 된다. 메모리가 끝없이 늘지 않도록 상한에서 비운다.
 */
const SUIT_CACHE_LIMIT = 200_000
const suitTableCache = new Map<string, CostTable>()

function cachedSuitTable(suit: readonly number[], maxBlocks: number): CostTable {
  const key = `${suit.join('')}/${maxBlocks}`
  const cached = suitTableCache.get(key)
  if (cached !== undefined) return cached
  if (suitTableCache.size >= SUIT_CACHE_LIMIT) suitTableCache.clear()
  const table = suitTable(suit, maxBlocks)
  suitTableCache.set(key, table)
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
