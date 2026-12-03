import type { Standing } from '../../../engine/game/match'

export type Rank = Standing['rank']

/** 기록을 나누는 칸. 단계 대국은 단계 번호, 홈에서 규칙을 고른 대국은 free 다. */
export type StatsLevel = 1 | 2 | 3 | 4 | 5 | 6 | 'free'

export type BucketKey = StatsLevel | 'total'

export const BUCKET_KEYS: readonly BucketKey[] = ['total', 1, 2, 3, 4, 5, 6, 'free']

/** 합계만 둔다. 비율은 보여 줄 때 나눈다 — 비율을 저장하면 대국을 더할 때 가중치를 잃는다. */
export interface LevelStats {
  matches: number
  rounds: number
  wins: number
  dealIns: number
  riichis: number
  rankSum: number
  winPointsSum: number
  /** 새것이 앞. RECENT_LIMIT 개까지. */
  recentRanks: Rank[]
}

export interface StatsData {
  version: 1
  buckets: Partial<Record<BucketKey, LevelStats>>
}

/** 한 국에서 내가 한 일. */
export interface RoundOutcome {
  won: boolean
  /** 본장·공탁을 뺀 화료 점수. 화료하지 않았으면 0. */
  winPoints: number
  dealtIn: boolean
  riichi: boolean
}

export interface MatchOutcome {
  level: StatsLevel
  rank: Rank
  rounds: RoundOutcome[]
}

export interface StatsSummary {
  matches: number
  rounds: number
  /** 나눌 수가 0 이면 null — 0% 와 「아직 없음」은 다르다. */
  winRate: number | null
  dealInRate: number | null
  riichiRate: number | null
  averageRank: number | null
  averageWinPoints: number | null
  recentRanks: Rank[]
}
