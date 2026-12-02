import { isYaochu, type TileKind } from '../tiles/tile'

/** kind 별 장수. 길이는 항상 KIND_COUNT 다. */
export type Counts = number[]

export const KIND_COUNT = 34
export const COPIES_PER_KIND = 4
export const FIRST_HONOR = 27
export const KINDS_PER_SUIT = 9
export const SUIT_FIRSTS: readonly TileKind[] = [0, 9, 18]
export const MAX_BLOCKS = 4
export const CHIITOI_PAIRS = 7
export const YAOCHU_KINDS: readonly TileKind[] = Array.from({ length: KIND_COUNT }, (_, k) => k).filter(isYaochu)

export function toCounts(kinds: readonly TileKind[]): Counts {
  const counts: Counts = new Array<number>(KIND_COUNT).fill(0)
  for (const kind of kinds) {
    if (!Number.isInteger(kind) || kind < 0 || kind >= KIND_COUNT) {
      throw new Error(`없는 패 kind 입니다: ${kind}`)
    }
    counts[kind] = countAt(counts, kind) + 1
  }
  return counts
}

/** noUncheckedIndexedAccess 아래에서 범위 밖 접근을 조용히 0 으로 넘기지 않으려고 따로 둔다. */
export function countAt(counts: readonly number[], kind: TileKind): number {
  const count = counts[kind]
  if (count === undefined) throw new Error(`counts 범위 밖 kind 입니다: ${kind}`)
  return count
}

export function totalOf(counts: Counts): number {
  return counts.reduce((sum, c) => sum + c, 0)
}

export function canStartShuntsu(kind: TileKind): boolean {
  return kind < FIRST_HONOR && kind % KINDS_PER_SUIT <= KINDS_PER_SUIT - 3
}
