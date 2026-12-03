import { STANDARD_RULES } from '../../../engine/rules/ruleset'
import type { ScoreResult } from '../../../engine/scoring/evaluate'
import { basePoints, MANGAN_BASE, YAKUMAN_BASE } from '../../../engine/scoring/points'
import { payoutOf, type WinWay } from './payout'

export const CHOICE_COUNT = 4

/** 판·부를 하나씩 잘못 세면 나오는 점수. 초보가 실제로 헷갈리는 자리라 오답 보기로 쓴다. */
const HAN_FU_SLIPS: readonly { han: number; fu: number }[] = [
  { han: -1, fu: 0 },
  { han: 1, fu: 0 },
  { han: 0, fu: -10 },
  { han: 0, fu: 10 },
  { han: 0, fu: 20 },
  { han: 2, fu: 0 },
  { han: -1, fu: 10 },
  { han: 1, fu: -10 },
]
const MIN_HAN = 1
const MIN_FU = 20
const LIMIT_BASES: readonly number[] = [MANGAN_BASE, 3000, 4000, 6000, YAKUMAN_BASE]

function slipTotals(score: ScoreResult, way: WinWay): number[] {
  // 역만 손은 판·부가 점수를 정하지 않는다.
  if (score.han === 0) return []
  return HAN_FU_SLIPS.filter((slip) => score.han + slip.han >= MIN_HAN && score.fu + slip.fu >= MIN_FU).map(
    (slip) => payoutOf(basePoints(score.han + slip.han, score.fu + slip.fu, STANDARD_RULES).base, way).total,
  )
}

/**
 * 정답 하나와 그럴듯한 오답 셋, 작은 점수부터. 오답은 판·부를 하나 잘못 센 값, 친·자를 바꾼 값,
 * 한도(만관~역만) 값 가운데 정답에 가까운 것부터 고른다. 난수를 쓰지 않아 같은 손이면 늘 같은 보기다.
 */
export function pointChoices(score: ScoreResult, way: WinWay): number[] {
  const correct = payoutOf(score.base, way).total
  const candidates = [
    ...slipTotals(score, way),
    payoutOf(score.base, { ...way, dealer: !way.dealer }).total,
    ...LIMIT_BASES.map((base) => payoutOf(base, way).total),
  ]
  const wrong = [...new Set(candidates)]
    .filter((points) => points !== correct)
    .sort((a, b) => Math.abs(a - correct) - Math.abs(b - correct) || a - b)
    .slice(0, CHOICE_COUNT - 1)
  if (wrong.length < CHOICE_COUNT - 1) throw new Error(`오답 보기를 ${CHOICE_COUNT - 1}개 만들지 못했습니다: ${correct}`)
  return [correct, ...wrong].sort((a, b) => a - b)
}
