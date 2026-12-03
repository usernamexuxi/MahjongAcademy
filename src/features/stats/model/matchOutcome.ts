import type { Standing } from '../../../engine/game/match'
import type { RoundState, Seat, WinRecord } from '../../../engine/game/types'
import { payments } from '../../../engine/scoring/points'
import type { MatchOutcome, RoundOutcome, StatsLevel } from './statsTypes'

/** 본장·공탁을 빼고 이 손만으로 받는 점수. 손의 크기를 재려는 것이라 덤은 넣지 않는다. */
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

export function roundOutcome(round: RoundState, seat: Seat): RoundOutcome {
  const result = round.result
  const wins = result?.type === 'win' ? result.wins : []
  const mine = wins.find((win) => win.seat === seat)
  return {
    won: mine !== undefined,
    winPoints: mine === undefined ? 0 : handValue(mine, round.dealer),
    dealtIn: wins.some((win) => win.from === seat),
    riichi: round.players[seat].riichi !== 'none',
  }
}

export interface MatchOutcomeInput {
  level: StatsLevel
  /** 끝난 국의 마지막 상태들. */
  rounds: readonly RoundState[]
  standings: readonly Standing[]
  seat: Seat
}

export function matchOutcome({ level, rounds, standings, seat }: MatchOutcomeInput): MatchOutcome {
  const standing = standings.find((entry) => entry.seat === seat)
  if (standing === undefined) throw new Error('최종 순위에 내 자리가 없습니다')
  return { level, rank: standing.rank, rounds: rounds.map((round) => roundOutcome(round, seat)) }
}
