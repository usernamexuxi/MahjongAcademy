import { ko } from '../../../shared/i18n/ko'
import { summarize } from './statsReducer'
import { BUCKET_KEYS, type BucketKey, type StatsData } from './statsTypes'

export interface StatsRow {
  key: keyof typeof ko.stats.metrics
  label: string
  value: string
}

export interface StatsCard {
  key: BucketKey
  title: string
  rows: StatsRow[]
}

const s = ko.stats

function orNone(value: number | null, format: (value: number) => string): string {
  return value === null ? s.none : format(value)
}

function bucketTitle(key: BucketKey): string {
  if (key === 'total') return s.buckets.total
  return key === 'free' ? s.buckets.free : s.buckets.level(key)
}

/** 기록이 있는 칸만, 전체 → 1~6단계 → 자유 대국 순서로 보여 줄 줄을 만든다. */
export function statsCards(data: StatsData): StatsCard[] {
  return BUCKET_KEYS.flatMap((key) => {
    const stats = data.buckets[key]
    if (stats === undefined || stats.matches === 0) return []
    const summary = summarize(stats)
    const rows: StatsRow[] = [
      { key: 'matches', label: s.metrics.matches, value: s.count(summary.matches) },
      { key: 'rounds', label: s.metrics.rounds, value: s.count(summary.rounds) },
      { key: 'winRate', label: s.metrics.winRate, value: orNone(summary.winRate, s.percent) },
      { key: 'dealInRate', label: s.metrics.dealInRate, value: orNone(summary.dealInRate, s.percent) },
      { key: 'riichiRate', label: s.metrics.riichiRate, value: orNone(summary.riichiRate, s.percent) },
      { key: 'averageRank', label: s.metrics.averageRank, value: orNone(summary.averageRank, s.rank) },
      { key: 'averageWinPoints', label: s.metrics.averageWinPoints, value: orNone(summary.averageWinPoints, s.points) },
      { key: 'recentRanks', label: s.metrics.recentRanks, value: s.ranks(summary.recentRanks) },
    ]
    return [{ key, title: bucketTitle(key), rows }]
  })
}
