import { countAt, toCounts } from '../../../engine/hand/counts'
import { shanten } from '../../../engine/hand/shanten'
import { ukeire, type UkeireEntry } from '../../../engine/hand/waits'
import { parseKinds } from '../../../engine/tiles/notation'
import type { TileKind } from '../../../engine/tiles/tile'
import type { Notation } from '../content/types'

export interface DiscardOption {
  kind: TileKind
  /** 이 패를 버린 뒤의 샹텐. 0 이면 텐파이. */
  shanten: number
  ukeire: UkeireEntry[]
  /** 유효패 장수 합. */
  count: number
}

export interface EfficiencyAnalysis {
  /** 좋은 버림패부터: 샹텐이 낮고, 같으면 유효패가 많은 순. */
  options: DiscardOption[]
  best: TileKind[]
}

const CLOSED_HAND = 0

function optionFor(counts: number[], kind: TileKind): DiscardOption {
  const rest = [...counts]
  rest[kind] = countAt(rest, kind) - 1
  // 버린 패는 내 버림패로 보이게 되므로 남은 장수에서 뺀다 — 결국 「4 − 14장 손에 있는 장수」다.
  const discarded = toCounts([kind])
  const entries = ukeire(rest, CLOSED_HAND, discarded)
  return {
    kind,
    shanten: shanten(rest, CLOSED_HAND).min,
    ukeire: entries,
    count: entries.reduce((sum, entry) => sum + entry.remaining, 0),
  }
}

function compare(a: DiscardOption, b: DiscardOption): number {
  return a.shanten - b.shanten || b.count - a.count || a.kind - b.kind
}

/** 14장 닫힌 손에서 무엇을 버리면 좋은지. 정답은 샹텐 최소 → 유효패 장수 최대(같으면 모두). */
export function analyzeDiscards(hand: Notation): EfficiencyAnalysis {
  const counts = toCounts(parseKinds(hand))
  const kinds = counts.flatMap((count, kind) => (count > 0 ? [kind] : []))
  const options = kinds.map((kind) => optionFor(counts, kind)).sort(compare)
  const top = options[0]
  if (top === undefined) throw new Error(`빈 손입니다: ${hand}`)
  const best = options.filter((option) => option.shanten === top.shanten && option.count === top.count)
  return { options, best: best.map((option) => option.kind).sort((a, b) => a - b) }
}
