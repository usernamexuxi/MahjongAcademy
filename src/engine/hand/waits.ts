import type { TileKind } from '../tiles/tile'
import { COPIES_PER_KIND, countAt, KIND_COUNT, type Counts } from './counts'
import { assertHandSize, shanten } from './shanten'

export interface UkeireEntry {
  kind: TileKind
  remaining: number
}

/**
 * 텐파이인 닫힌 손(13 − 3×울음 장)이 화료할 수 있는 kind, 오름차순. 노텐이면 빈 배열.
 * 손에 이미 4장 있는 kind 는 뽑을 수 없으니 뺀다. 남이 버린·보이는 패는 여기서 보지 않는다(유효패 몫).
 */
export function waits(counts13: Counts, meldCount: number): TileKind[] {
  assertWaitingSize(counts13, meldCount)
  return drawableKinds(counts13).filter((kind) => shanten(withOneMore(counts13, kind), meldCount).min === -1)
}

/**
 * 한 장 들어오면 샹텐이 줄어드는 kind 와 아직 남은 장수(4 − 손 − 보이는 패), kind 오름차순.
 * 손과 보이는 패를 합쳐 4장을 넘는 kind 가 있으면 입력이 잘못된 것이므로 예외를 던진다.
 */
export function ukeire(counts: Counts, meldCount: number, visible: Counts): UkeireEntry[] {
  assertWaitingSize(counts, meldCount)
  const remainingOf = remainingCounts(counts, visible)
  const current = shanten(counts, meldCount).min
  return drawableKinds(counts)
    .filter((kind) => shanten(withOneMore(counts, kind), meldCount).min < current)
    .map((kind) => ({ kind, remaining: countAt(remainingOf, kind) }))
}

function assertWaitingSize(counts: Counts, meldCount: number): void {
  assertHandSize(counts, meldCount)
  const total = counts.reduce((sum, c) => sum + c, 0)
  if (total % 3 !== 1) throw new Error(`대기·유효패는 한 장 들어오기 전의 손(3n+1장)으로 구합니다: ${total}장`)
}

function drawableKinds(counts: Counts): TileKind[] {
  return Array.from({ length: KIND_COUNT }, (_, kind) => kind).filter(
    (kind) => countAt(counts, kind) < COPIES_PER_KIND,
  )
}

function withOneMore(counts: Counts, kind: TileKind): Counts {
  const next = [...counts]
  next[kind] = countAt(next, kind) + 1
  return next
}

function remainingCounts(counts: Counts, visible: Counts): Counts {
  return counts.map((inHand, kind) => {
    const remaining = COPIES_PER_KIND - inHand - countAt(visible, kind)
    if (remaining < 0) throw new Error(`kind ${kind} 가 손과 보이는 패를 합쳐 4장을 넘습니다`)
    return remaining
  })
}
