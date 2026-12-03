import type { BucketKey, LevelStats, MatchOutcome, StatsData, StatsSummary } from './statsTypes'

export const RECENT_LIMIT = 10

export const EMPTY_STATS: StatsData = { version: 1, buckets: {} }

const EMPTY_LEVEL: LevelStats = {
  matches: 0,
  rounds: 0,
  wins: 0,
  dealIns: 0,
  riichis: 0,
  rankSum: 0,
  winPointsSum: 0,
  recentRanks: [],
}

function count(outcome: MatchOutcome, pick: (round: MatchOutcome['rounds'][number]) => boolean): number {
  return outcome.rounds.filter(pick).length
}

function addTo(stats: LevelStats, outcome: MatchOutcome): LevelStats {
  return {
    matches: stats.matches + 1,
    rounds: stats.rounds + outcome.rounds.length,
    wins: stats.wins + count(outcome, (round) => round.won),
    dealIns: stats.dealIns + count(outcome, (round) => round.dealtIn),
    riichis: stats.riichis + count(outcome, (round) => round.riichi),
    rankSum: stats.rankSum + outcome.rank,
    winPointsSum: stats.winPointsSum + outcome.rounds.reduce((sum, round) => sum + round.winPoints, 0),
    recentRanks: [outcome.rank, ...stats.recentRanks].slice(0, RECENT_LIMIT),
  }
}

/** 끝낸 대국 하나를 그 단계 칸과 전체 칸에 더한다. */
export function addMatch(data: StatsData, outcome: MatchOutcome): StatsData {
  const keys: BucketKey[] = [outcome.level, 'total']
  const buckets = { ...data.buckets }
  for (const key of keys) buckets[key] = addTo(buckets[key] ?? EMPTY_LEVEL, outcome)
  return { ...data, buckets }
}

function ratio(part: number, whole: number): number | null {
  return whole === 0 ? null : part / whole
}

export function summarize(stats: LevelStats): StatsSummary {
  return {
    matches: stats.matches,
    rounds: stats.rounds,
    winRate: ratio(stats.wins, stats.rounds),
    dealInRate: ratio(stats.dealIns, stats.rounds),
    riichiRate: ratio(stats.riichis, stats.rounds),
    averageRank: ratio(stats.rankSum, stats.matches),
    averageWinPoints: ratio(stats.winPointsSum, stats.wins),
    recentRanks: stats.recentRanks,
  }
}
