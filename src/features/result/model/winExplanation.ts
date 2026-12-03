import type { Seat, WinRecord } from '../../../engine/game/types'
import type { ScoreResult } from '../../../engine/scoring/evaluate'
import { payments } from '../../../engine/scoring/points'
import { ko } from '../../../shared/i18n/ko'
import { withOccurrenceKeys } from '../../../shared/lib/occurrenceKeys'

export interface ExplanationRow {
  key: string
  label: string
  value: string
}

export interface WinExplanation {
  /** 역과 도라 줄. 판 합계가 점수를 정하는 차례 그대로다. */
  rows: ExplanationRow[]
  /** 부가 점수에 영향을 줄 때만 있다(판 한도·역만이면 null). */
  fu: { items: ExplanationRow[]; total: string } | null
  pointsLine: string
  /** 판·부(또는 만관 등) 부분. 쉬운 말 풀이에서 따로 쓴다. */
  parts: string
  /** 본장·공탁을 뺀 이 손만의 점수. */
  handValue: number
  /** 본장·공탁으로 더 받은 점수. 없으면 0. */
  extra: number
  /** 본장·공탁을 함께 받았으면 화료 점수와 나눠 적는다. 없으면 null. */
  bonusLine: string | null
}

/** 5판부터는 부와 상관없이 만관 이상으로 정해진다. */
const HAN_DECIDES_LIMIT = 5

function isYakumanHand(score: ScoreResult): boolean {
  // 역만 역으로 된 손은 han 이 0 이다. 헤아림 역만은 판이 있으므로 여기에 들지 않는다.
  return score.limit === 'yakuman' && score.han === 0
}

function fuMatters(score: ScoreResult): boolean {
  return !isYakumanHand(score) && score.han < HAN_DECIDES_LIMIT
}

function yakuRows(score: ScoreResult): ExplanationRow[] {
  const yakuman = isYakumanHand(score)
  return score.yaku.map((yaku) => ({
    key: yaku.id,
    label: ko.yaku[yaku.id],
    value: yakuman ? ko.result.yakuman : ko.result.han(yaku.han),
  }))
}

function doraRows(win: WinRecord): ExplanationRow[] {
  const { score } = win
  if (isYakumanHand(score)) return []
  const rows: ExplanationRow[] = []
  if (score.dora > 0) rows.push({ key: 'dora', label: ko.result.dora, value: ko.result.han(score.dora) })
  // 리치한 화료자만 뒷도라를 본다. 0 이어도 확인했다는 사실을 보여 준다.
  if (win.uraIndicators.length > 0) {
    rows.push({ key: 'uraDora', label: ko.result.uraDora, value: ko.result.han(score.uraDora) })
  }
  if (score.redDora > 0) rows.push({ key: 'redDora', label: ko.result.redDora, value: ko.result.han(score.redDora) })
  return rows
}

/** 같은 부 항목(안커 둘 등)이 겹칠 수 있다. */
function fuRows(score: ScoreResult): ExplanationRow[] {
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

/** 본장·공탁을 빼고 이 손만으로 받는 점수. 책임지불이어도 화료자가 받는 합은 같다. */
function handValue(win: WinRecord, dealer: Seat): number {
  const paid = payments({
    base: win.score.base,
    isDealer: win.seat === dealer,
    isTsumo: win.from === null,
    winner: win.seat,
    dealer,
    discarder: win.from,
    honba: 0,
    liable: win.liable,
  })
  return paid[win.seat]
}

/**
 * 화료 한 건의 풀이. received 는 이 화료자의 실제 점수 변화(result.deltas)로,
 * 본장·공탁까지 받은 값이다.
 */
export function explainWin(win: WinRecord, dealer: Seat, received: number): WinExplanation {
  const { score } = win
  const value = handValue(win, dealer)
  const extra = received - value
  const parts = scoreParts(score)
  return {
    parts,
    handValue: value,
    extra,
    rows: [...yakuRows(score), ...doraRows(win)],
    fu: fuMatters(score) ? { items: fuRows(score), total: ko.result.fu(score.fu) } : null,
    pointsLine: ko.result.pointsLine(parts, received),
    bonusLine: extra > 0 ? ko.result.bonusLine(value, extra) : null,
  }
}
