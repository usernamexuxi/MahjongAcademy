import type { TileKind } from '../tiles/tile'
import { canStartShuntsu, CHIITOI_PAIRS, countAt, KIND_COUNT, totalOf, YAOCHU_KINDS, type Counts } from './counts'

export type Block = { type: 'shuntsu' | 'koutsu'; first: TileKind }

/** 닫힌 손 부분만의 분해다. 울음은 호출하는 쪽이 따로 들고 있다. */
export interface Decomposition {
  pair: TileKind
  blocks: Block[]
}

/** 한 kind 에서 한꺼번에 떼어 내는 커쯔·슌쯔 개수. */
interface BlocksAt {
  kind: TileKind
  koutsu: number
  shuntsu: number
}

const CLOSED_HAND_SIZE = 14

/**
 * 머리 + 몸통으로 나누는 모든 방법을 중복 없이 돌려준다.
 * 순서는 머리 kind 오름차순, 같은 머리 안에서는 커쯔를 먼저 쓰는 분해가 앞이다.
 * 완성형이 아니면 빈 배열. 장수가 3n+2 가 아니면 예외를 던진다.
 */
export function decomposeStandard(counts: Counts): Decomposition[] {
  if (totalOf(counts) % 3 !== 2) {
    throw new Error(`분해할 손은 3n+2 장이어야 합니다: ${totalOf(counts)}장`)
  }
  const work = [...counts]
  const result: Decomposition[] = []
  for (let pair = 0; pair < KIND_COUNT; pair++) {
    if (countAt(work, pair) < 2) continue
    work[pair] = countAt(work, pair) - 2
    for (const blocks of extractBlocks(work, 0)) result.push({ pair, blocks })
    work[pair] = countAt(work, pair) + 2
  }
  return result
}

/**
 * 가장 작은 kind 의 장수를 「커쯔 0~1개 + 나머지는 전부 그 kind 에서 시작하는 슌쯔」로만 나눈다.
 * 같은 몸통 묶음을 다른 순서로 두 번 세지 않게 하려고 한 kind 에서 쓸 개수를 한 번에 정한다.
 */
function extractBlocks(work: number[], from: TileKind): Block[][] {
  const kind = firstPresent(work, from)
  if (kind === null) return [[]]
  const count = countAt(work, kind)
  const results: Block[][] = []
  for (const koutsu of count >= 3 ? [1, 0] : [0]) {
    const shuntsu = count - 3 * koutsu
    if (!canTakeShuntsu(work, kind, shuntsu)) continue
    const take: BlocksAt = { kind, koutsu, shuntsu }
    applyAt(work, take, -1)
    const prefix = blocksAt(take)
    for (const rest of extractBlocks(work, kind + 1)) results.push([...prefix, ...rest])
    applyAt(work, take, 1)
  }
  return results
}

function firstPresent(work: readonly number[], from: TileKind): TileKind | null {
  for (let kind = from; kind < KIND_COUNT; kind++) {
    if (countAt(work, kind) > 0) return kind
  }
  return null
}

function canTakeShuntsu(work: readonly number[], kind: TileKind, shuntsu: number): boolean {
  if (shuntsu === 0) return true
  return canStartShuntsu(kind) && countAt(work, kind + 1) >= shuntsu && countAt(work, kind + 2) >= shuntsu
}

function applyAt(work: number[], { kind, koutsu, shuntsu }: BlocksAt, sign: number): void {
  work[kind] = countAt(work, kind) + sign * (3 * koutsu + shuntsu)
  if (shuntsu === 0) return
  work[kind + 1] = countAt(work, kind + 1) + sign * shuntsu
  work[kind + 2] = countAt(work, kind + 2) + sign * shuntsu
}

function blocksAt({ kind, koutsu, shuntsu }: BlocksAt): Block[] {
  const koutsuBlocks: Block[] = Array.from({ length: koutsu }, () => ({ type: 'koutsu', first: kind }))
  const shuntsuBlocks: Block[] = Array.from({ length: shuntsu }, () => ({ type: 'shuntsu', first: kind }))
  return [...koutsuBlocks, ...shuntsuBlocks]
}

/** 서로 다른 일곱 쌍. 같은 패 4장은 두 쌍으로 치지 않는다(일반적인 리치마작 규칙). */
export function isChiitoi(counts: Counts): boolean {
  return totalOf(counts) === CLOSED_HAND_SIZE && counts.filter((c) => c === 2).length === CHIITOI_PAIRS
}

export function isKokushi(counts: Counts): boolean {
  if (totalOf(counts) !== CLOSED_HAND_SIZE) return false
  const everyYaochu = YAOCHU_KINDS.every((kind) => countAt(counts, kind) >= 1)
  const yaochuTotal = YAOCHU_KINDS.reduce((sum, kind) => sum + countAt(counts, kind), 0)
  return everyYaochu && yaochuTotal === CLOSED_HAND_SIZE
}

const BLOCK_SIZE = 3

/** 3장이 몸통(슌쯔·커쯔) 하나인지. 손 전체가 아니라 고른 3장만 볼 때 쓴다(튜토리얼 판정). */
export function blockOf(kinds: readonly TileKind[]): Block | null {
  if (kinds.length !== BLOCK_SIZE) return null
  const [a, b, c] = [...kinds].sort((x, y) => x - y)
  if (a === undefined || b === undefined || c === undefined) return null
  if (a === b && b === c) return { type: 'koutsu', first: a }
  if (canStartShuntsu(a) && b === a + 1 && c === a + 2) return { type: 'shuntsu', first: a }
  return null
}
