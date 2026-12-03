import type { ScoreResult } from '../../../engine/scoring/evaluate'
import { ko } from '../../../shared/i18n/ko'
import { withOccurrenceKeys } from '../../../shared/lib/occurrenceKeys'
import type { Payout } from './payout'

export interface BreakdownRow {
  key: string
  label: string
  value: string
}

export interface ScoreBreakdown {
  /** 역과 도라 줄. 이 판을 모두 더한 것이 판수다. */
  rows: BreakdownRow[]
  /** 부가 점수를 정할 때만 있다(5판 이상·역만이면 null). */
  fu: { items: BreakdownRow[]; total: string } | null
  pointsLine: string
  payLine: string
}

/** 5판부터는 부와 상관없이 만관 이상으로 정해진다. */
const HAN_DECIDES_LIMIT = 5

// 역만 역으로 된 손은 han 이 0 이다. 헤아림 역만은 판이 있으므로 여기에 들지 않는다.
const isYakumanHand = (score: ScoreResult) => score.limit === 'yakuman' && score.han === 0
const fuMatters = (score: ScoreResult) => !isYakumanHand(score) && score.han < HAN_DECIDES_LIMIT

function yakuRows(score: ScoreResult): BreakdownRow[] {
  const value = (han: number) => (isYakumanHand(score) ? ko.result.yakuman : ko.result.han(han))
  return score.yaku.map((yaku) => ({ key: yaku.id, label: ko.yaku[yaku.id], value: value(yaku.han) }))
}

function doraRows(score: ScoreResult): BreakdownRow[] {
  if (isYakumanHand(score)) return []
  const rows: BreakdownRow[] = []
  if (score.dora > 0) rows.push({ key: 'dora', label: ko.result.dora, value: ko.result.han(score.dora) })
  if (score.redDora > 0) rows.push({ key: 'redDora', label: ko.result.redDora, value: ko.result.han(score.redDora) })
  return rows
}

function fuRows(score: ScoreResult): BreakdownRow[] {
  return withOccurrenceKeys(score.fuItems, (item) => item.label).map(({ key, item }) => ({
    key,
    label: ko.result.fuLabel[item.label],
    value: ko.result.fu(item.fu),
  }))
}

function scoreParts(score: ScoreResult): string {
  if (isYakumanHand(score)) return ko.result.yakumanTimes(score.yakumanCount)
  const han = ko.result.han(score.han)
  if (score.limit === null) return `${han} ${ko.result.fu(score.fu)}`
  const limit = ko.result.limit[score.limit]
  return fuMatters(score) ? `${han} ${ko.result.fu(score.fu)} ${limit}` : `${han} ${limit}`
}

function payLine(payout: Payout): string {
  const text = ko.drills.scoring
  if (payout.kind === 'ron') return text.payRon(payout.fromDiscarder)
  if (payout.kind === 'dealerTsumo') return text.payDealerTsumo(payout.fromEachChild)
  return text.payChildTsumo(payout.fromDealer, payout.fromEachChild)
}

/** 점수 계산 문제의 풀이: 역·도라 → 부 → 판·부 점수 → 누가 얼마를 내는지. */
export function breakdownOf(score: ScoreResult, payout: Payout): ScoreBreakdown {
  return {
    rows: [...yakuRows(score), ...doraRows(score)],
    fu: fuMatters(score) ? { items: fuRows(score), total: ko.result.fu(score.fu) } : null,
    pointsLine: ko.result.pointsLine(scoreParts(score), payout.total),
    payLine: payLine(payout),
  }
}
