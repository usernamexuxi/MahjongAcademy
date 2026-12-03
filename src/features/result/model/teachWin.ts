import type { Seat, WinRecord } from '../../../engine/game/types'
import type { RuleSet } from '../../../engine/rules/ruleset'
import { ko } from '../../../shared/i18n/ko'
import type { ExplanationRow, WinExplanation } from './winExplanation'

const t = ko.teach.result

export interface MeaningRow extends ExplanationRow {
  /** 역이면 한 줄 뜻. 도라 줄은 null. */
  meaning: string | null
}

export interface TeachWin {
  /** 누가 어떻게 났고 누가 내는지. */
  summary: string[]
  rows: MeaningRow[]
  /** 점수를 쉬운 말로. 본장·공탁을 받았으면 그 뜻까지. */
  points: string[]
}

function summaryOf(win: WinRecord, dealer: Seat): string[] {
  const seat = ko.table.seatNames[win.seat]
  const head =
    win.from === null
      ? win.seat === dealer
        ? t.tsumoSummaryDealer(seat)
        : t.tsumoSummary(seat)
      : t.ronSummary(seat, ko.table.seatNames[win.from])
  return win.liable === null ? [head] : [head, t.liableSummary(ko.table.seatNames[win.liable])]
}

/** 리치하지 않았거나 뒷도라가 0 이면 초보에게는 소음이라 뺀다. */
function meaningRows(win: WinRecord, explained: WinExplanation): MeaningRow[] {
  const yakuIds = new Set<string>(win.score.yaku.map((yaku) => yaku.id))
  return explained.rows
    .filter((row) => !(row.key === 'uraDora' && win.score.uraDora === 0))
    .map((row) => {
      const yaku = win.score.yaku.find((entry) => entry.id === row.key)
      return { ...row, meaning: yakuIds.has(row.key) && yaku !== undefined ? t.yakuMeaning[yaku.id] : null }
    })
}

function pointsOf(explained: WinExplanation, rules: RuleSet): string[] {
  const lines = [t.handValue(explained.parts, explained.handValue)]
  if (explained.extra > 0) lines.push(t.bonus(explained.extra), t.honbaMeaning(rules.honbaPoints), t.sticksMeaning(rules.riichiStick))
  return lines
}

/** 초보 단계 화료 창의 쉬운 풀이. 역·점수 계산 자체는 explainWin 을 그대로 쓴다. */
export function teachWin(win: WinRecord, explained: WinExplanation, context: { dealer: Seat; rules: RuleSet }): TeachWin {
  return { summary: summaryOf(win, context.dealer), rows: meaningRows(win, explained), points: pointsOf(explained, context.rules) }
}
