import type { Counts } from '../../../src/engine/hand/counts'
import { createRng, shuffle } from '../../../src/engine/tiles/rng'

const KIND_COUNT = 34
const COPIES = 4
const FIRST_HONOR = 27

/** 136장 패산에서 앞의 n장을 뽑아 counts 로 만든다. 시드가 같으면 같은 손이다. */
export function randomCounts(seed: number, size: number): Counts {
  const kinds = Array.from({ length: KIND_COUNT * COPIES }, (_, i) => Math.floor(i / COPIES))
  const counts: Counts = new Array<number>(KIND_COUNT).fill(0)
  for (const kind of shuffle(kinds, createRng(seed)).slice(0, size)) {
    counts[kind] = (counts[kind] ?? 0) + 1
  }
  return counts
}

/** 머리 + 몸통 4개로 무작위 완성형(14장)을 만든다. 같은 패 5장째가 필요하면 그 몸통은 다시 뽑는다. */
export function randomCompleteCounts(seed: number): Counts {
  const rng = createRng(seed)
  const counts: Counts = new Array<number>(KIND_COUNT).fill(0)
  counts[Math.floor(rng() * KIND_COUNT)] = 2
  let blocks = 0
  while (blocks < 4) {
    if (tryAddBlock(counts, rng)) blocks++
  }
  return counts
}

function tryAddBlock(counts: Counts, rng: () => number): boolean {
  const first = Math.floor(rng() * KIND_COUNT)
  const sequence = rng() < 0.6 && first < FIRST_HONOR && first % 9 <= 6
  const kinds = sequence ? [first, first + 1, first + 2] : [first, first, first]
  const next = [...counts]
  for (const kind of kinds) next[kind] = (next[kind] ?? 0) + 1
  if (next.some((c) => c > COPIES)) return false
  next.forEach((c, i) => (counts[i] = c))
  return true
}

export function withDelta(counts: Counts, kind: number, delta: number): Counts {
  const next = [...counts]
  next[kind] = (next[kind] ?? 0) + delta
  return next
}
