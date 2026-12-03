import type { RuleSet } from '../../../engine/rules/ruleset'
import type { Seat } from '../../../engine/game/types'
import { ko } from '../../../shared/i18n/ko'
import type { DrawResult } from './drawTitle'

const t = ko.teach.result
const SEAT_COUNT = 4

function seatNames(seats: readonly Seat[]): string {
  return seats.map((seat) => ko.table.seatNames[seat]).join('·')
}

/** 초보 단계 유국 창 맨 위의 쉬운 풀이: 왜 끝났고 점수를 누가 주고받는지. */
export function teachDraw(result: DrawResult, rules: RuleSet): string[] {
  if (result.type === 'abortive') return [t.abortive(result.reason)]
  if (result.nagashi.length > 0) return [t.exhaustive, t.nagashi(seatNames(result.nagashi))]
  const exchange = result.tenpai.length > 0 && result.tenpai.length < SEAT_COUNT
  return [t.exhaustive, exchange ? t.notenPays(seatNames(result.tenpai), rules.notenPenalty) : t.noExchange]
}
