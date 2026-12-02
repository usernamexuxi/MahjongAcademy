/**
 * 시험용 대조 기준: 몸통·탑쯔를 재귀로 빼는 고전 공식(2×몸통수 − 2×몸통 − 탑쯔 − 머리).
 * 손에 4장 있는 패를 5장째로 기다리는 꼴은 텐파이로 잘못 세므로, 4장 보유가 없는 손에서만 비교한다.
 */
export function referenceStandardShanten(counts: readonly number[], maxBlocks: number): number {
  const work = [...counts]
  let best = Infinity
  const visit = (from: number, found: Found) => {
    const kind = work.findIndex((c, k) => k >= from && c > 0)
    if (kind === -1) {
      const taatsu = Math.min(found.taatsu, maxBlocks - found.blocks)
      best = Math.min(best, 2 * maxBlocks - 2 * found.blocks - taatsu - found.pair)
      return
    }
    for (const shape of SHAPES) {
      if (!shape.fits(found) || !takeIfPresent(work, kind, shape.offsets)) continue
      visit(kind, shape.next(found))
      shape.offsets.forEach((o) => (work[kind + o] = (work[kind + o] ?? 0) + 1))
    }
  }
  visit(0, { blocks: 0, taatsu: 0, pair: 0 })
  return best
}

interface Found {
  blocks: number
  taatsu: number
  pair: number
}

interface Shape {
  offsets: number[]
  fits: (found: Found) => boolean
  next: (found: Found) => Found
}

const always = () => true
const SHAPES: Shape[] = [
  { offsets: [0, 0, 0], fits: always, next: (f) => ({ ...f, blocks: f.blocks + 1 }) },
  { offsets: [0, 1, 2], fits: always, next: (f) => ({ ...f, blocks: f.blocks + 1 }) },
  { offsets: [0, 0], fits: (f) => f.pair === 0, next: (f) => ({ ...f, pair: 1 }) },
  { offsets: [0, 0], fits: always, next: (f) => ({ ...f, taatsu: f.taatsu + 1 }) },
  { offsets: [0, 1], fits: always, next: (f) => ({ ...f, taatsu: f.taatsu + 1 }) },
  { offsets: [0, 2], fits: always, next: (f) => ({ ...f, taatsu: f.taatsu + 1 }) },
  { offsets: [0], fits: always, next: (f) => f },
]

function takeIfPresent(work: number[], kind: number, offsets: number[]): boolean {
  const sameSuit = offsets.every((o) => o === 0 || (kind < 27 && (kind % 9) + o <= 8))
  const need = new Map<number, number>()
  offsets.forEach((o) => need.set(kind + o, (need.get(kind + o) ?? 0) + 1))
  const enough = [...need].every(([k, n]) => (work[k] ?? 0) >= n)
  if (!sameSuit || !enough) return false
  offsets.forEach((o) => (work[kind + o] = (work[kind + o] ?? 0) - 1))
  return true
}
