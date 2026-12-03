import { ko } from '../../../shared/i18n/ko'
import type { Announcement, StickProblem } from '../model/stickProblems'

const text = ko.practice.sticks

function announcementText(announcement: Announcement): string {
  switch (announcement.kind) {
    case 'ron':
      return text.announce(announcement.points)
    case 'childTsumo':
      return text.announceSplit(announcement.child, announcement.dealer)
    case 'dealerTsumo':
      return text.announceAll(announcement.each)
  }
}

/** 문제 상황을 문단 몇 개로. 본장이 있으면 화료자가 말한 점수에 직접 더해야 한다. */
export function stickProblemLines(problem: StickProblem): string[] {
  if (problem.kind === 'riichi') return [text.riichi]
  const { spec } = problem
  const winner = spec.dealerWin ? text.winnerDealer : text.winnerChild
  const han = problem.limit ? text.hanOnly(spec.han) : text.hanFu(spec.han, spec.fu)
  const situation = spec.tsumo
    ? text.tsumoWin(winner, han, spec.payerIsDealer ? text.payerDealer : text.payerChild)
    : text.ronWin(winner, han)
  const lines = [situation, announcementText(problem.announcement)]
  if (spec.honba > 0) lines.push(text.honba(spec.honba))
  return lines
}

/** 낸 합과 낼 점수를 비교한 풀이 한 줄. */
export function paymentFeedback(paid: number, owed: number): string {
  if (paid === owed) return text.paid(owed)
  return paid > owed ? text.tooMuch(paid - owed) : text.tooLittle(owed - paid)
}
