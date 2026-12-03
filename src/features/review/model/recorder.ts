import type { MatchState } from '../../../engine/game/match'
import type { RoundState } from '../../../engine/game/types'
import type { Decision, MatchRecord, RoundRecord } from './reviewTypes'

/** 한 국에서 내가 고를 일은 타패·울음 응답을 합쳐도 이보다 훨씬 적다. 상한은 버그로 끝없이 쌓이는 것만 막는다. */
export const MAX_DECISIONS_PER_ROUND = 80
/** 반장전에 연장이 이어져도 이만큼이면 넉넉하다. */
export const MAX_ROUNDS = 40

export const EMPTY_RECORD: MatchRecord = { rounds: [] }

function withRound(record: MatchRecord, index: number, change: (round: RoundRecord) => RoundRecord): MatchRecord {
  const existing = record.rounds.find((round) => round.index === index)
  if (existing === undefined) {
    if (record.rounds.length >= MAX_ROUNDS) return record
    return { rounds: [...record.rounds, change({ index, decisions: [], end: null })] }
  }
  const changed = change(existing)
  if (changed === existing) return record
  return { rounds: record.rounds.map((round) => (round === existing ? changed : round)) }
}

/**
 * 내 선택 하나를 그 국에 붙인다. 고를 것이 하나뿐이던 차례는 남기지 않는다. 같은 뷰에서 다시 누른 것은
 * 엔진이 버리므로(국면이 이미 바뀜) 기록도 처음 것만 둔다.
 */
export function recordDecision(record: MatchRecord, roundIndex: number, decision: Decision): MatchRecord {
  if (decision.view.legal.length <= 1) return record
  return withRound(record, roundIndex, (round) => {
    const last = round.decisions[round.decisions.length - 1]
    if (last?.view === decision.view || round.decisions.length >= MAX_DECISIONS_PER_ROUND) return round
    return { ...round, decisions: [...round.decisions, decision] }
  })
}

/**
 * 지금 국이 대국에서 몇 번째인가. 끝난 국을 대국에 반영하면(nextRound) 기록이 하나 늘지만, 대국이 끝나거나
 * 화료중지를 기다릴 때는 같은 국이 그대로 남는다 — 그때도 같은 번호여야 국이 둘로 세지지 않는다.
 */
export function roundIndexOf(match: MatchState): number {
  const settled = match.history.length > 0 && match.history[match.history.length - 1] === match.round.result
  return settled ? match.history.length - 1 : match.history.length
}

/** 끝난 국의 대국 상태를 붙인다. 같은 국을 다시 알리면(반영·화료중지 고르기) 처음 것을 둔다. */
export function recordRoundEnd(record: MatchRecord, roundIndex: number, end: MatchState): MatchRecord {
  return withRound(record, roundIndex, (round) => (round.end?.round === end.round ? round : { ...round, end }))
}

/** 끝난 국의 마지막 상태들, 국 순서대로. */
export function endedRounds(record: MatchRecord): RoundState[] {
  return record.rounds.flatMap((round) => (round.end === null ? [] : [round.end.round]))
}
