import { EMPTY_STATS, RECENT_LIMIT } from './statsReducer'
import { BUCKET_KEYS, type LevelStats, type Rank, type StatsData } from './statsTypes'

const COUNT_FIELDS = ['matches', 'rounds', 'wins', 'dealIns', 'riichis', 'rankSum', 'winPointsSum'] as const
const RANKS: readonly Rank[] = [1, 2, 3, 4]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isRank(value: unknown): value is Rank {
  return RANKS.some((rank) => rank === value)
}

function parseRanks(value: unknown): Rank[] | null {
  if (!Array.isArray(value) || value.length > RECENT_LIMIT) return null
  const ranks = value.filter(isRank)
  return ranks.length === value.length ? ranks : null
}

/** 손으로 고쳤거나 다른 판의 자료면 서로 맞지 않는 합계가 나온다. 그런 칸은 통째로 버린다. */
function consistent(stats: LevelStats): boolean {
  const { matches, rounds } = stats
  return (
    stats.wins <= rounds &&
    stats.dealIns <= rounds &&
    stats.riichis <= rounds &&
    stats.recentRanks.length <= matches &&
    stats.rankSum >= matches &&
    stats.rankSum <= matches * RANKS.length
  )
}

function parseLevel(value: unknown): LevelStats | null {
  if (!isRecord(value)) return null
  const recentRanks = parseRanks(value.recentRanks)
  if (recentRanks === null || !COUNT_FIELDS.every((field) => isCount(value[field]))) return null
  const stats: LevelStats = {
    matches: Number(value.matches),
    rounds: Number(value.rounds),
    wins: Number(value.wins),
    dealIns: Number(value.dealIns),
    riichis: Number(value.riichis),
    rankSum: Number(value.rankSum),
    winPointsSum: Number(value.winPointsSum),
    recentRanks,
  }
  return consistent(stats) ? stats : null
}

/** 저장소에서 읽은 값을 좁힌다. 모르는 판·모양이면 빈 기록, 칸 하나가 망가졌으면 그 칸만 버린다. */
export function parseStats(raw: unknown): StatsData {
  if (!isRecord(raw) || raw.version !== EMPTY_STATS.version || !isRecord(raw.buckets)) return EMPTY_STATS
  const source = raw.buckets
  const buckets: StatsData['buckets'] = {}
  for (const key of BUCKET_KEYS) {
    const level = parseLevel(source[String(key)])
    if (level !== null) buckets[key] = level
  }
  return { version: EMPTY_STATS.version, buckets }
}
