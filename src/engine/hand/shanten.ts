import { isYaochu } from '../tiles/tile'
import { countAt, MAX_BLOCKS, totalOf, type Counts } from './counts'
import { standardDistance } from './standardDistance'

export interface Shanten {
  standard: number
  chiitoi: number
  kokushi: number
  min: number
}

const CHIITOI_PAIRS = 7
const KOKUSHI_KINDS = 13

/**
 * 닫힌 손(13 − 3×울음 또는 14 − 3×울음 장)의 샹텐. 텐파이 0, 완성 −1.
 * 울음이 있으면 치또이쯔·국사무쌍은 만들 수 없으므로 Infinity.
 * 장수가 울음 수와 맞지 않으면 예외를 던진다.
 */
export function shanten(counts: Counts, meldCount: number): Shanten {
  assertHandSize(counts, meldCount)
  const standard = standardDistance(counts, MAX_BLOCKS - meldCount) - 1
  const closed = meldCount === 0
  const chiitoi = closed ? chiitoiShanten(counts) : Infinity
  const kokushi = closed ? kokushiShanten(counts) : Infinity
  return { standard, chiitoi, kokushi, min: Math.min(standard, chiitoi, kokushi) }
}

export function assertHandSize(counts: Counts, meldCount: number): void {
  if (!Number.isInteger(meldCount) || meldCount < 0 || meldCount > MAX_BLOCKS) {
    throw new Error(`울음 수는 0~${MAX_BLOCKS} 이어야 합니다: ${meldCount}`)
  }
  const total = totalOf(counts)
  const waiting = 13 - 3 * meldCount
  if (total !== waiting && total !== waiting + 1) {
    throw new Error(`울음 ${meldCount}개의 닫힌 손은 ${waiting} 또는 ${waiting + 1}장이어야 합니다: ${total}장`)
  }
}

/** 같은 패 4장은 한 쌍으로만 치므로, 종류가 7가지 미만이면 새 종류를 두 장씩 들여와야 한다. */
function chiitoiShanten(counts: Counts): number {
  const pairs = counts.filter((c) => c >= 2).length
  const kinds = counts.filter((c) => c >= 1).length
  return CHIITOI_PAIRS - 1 - pairs + Math.max(0, CHIITOI_PAIRS - kinds)
}

function kokushiShanten(counts: Counts): number {
  const yaochuCounts = counts.map((_, kind) => kind).filter(isYaochu).map((kind) => countAt(counts, kind))
  const kinds = yaochuCounts.filter((c) => c >= 1).length
  const hasPair = yaochuCounts.some((c) => c >= 2)
  return KOKUSHI_KINDS - kinds - (hasPair ? 1 : 0)
}
