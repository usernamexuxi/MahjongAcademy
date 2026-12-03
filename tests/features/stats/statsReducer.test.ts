import { describe, expect, test } from 'vitest'
import { addMatch, EMPTY_STATS, summarize } from '../../../src/features/stats/model/statsReducer'
import type { MatchOutcome, RoundOutcome } from '../../../src/features/stats/model/statsTypes'

const WIN: RoundOutcome = { won: true, winPoints: 8000, dealtIn: false, riichi: true }
const DEAL_IN: RoundOutcome = { won: false, winPoints: 0, dealtIn: true, riichi: false }
const QUIET: RoundOutcome = { won: false, winPoints: 0, dealtIn: false, riichi: false }

const outcome = (level: MatchOutcome['level'], rank: MatchOutcome['rank'], rounds: RoundOutcome[]): MatchOutcome => ({
  level,
  rank,
  rounds,
})

describe('addMatch — 대국 하나를 더한다', () => {
  test('그 단계와 전체에 같이 쌓는다', () => {
    const data = addMatch(EMPTY_STATS, outcome(3, 2, [WIN, DEAL_IN, QUIET]))
    for (const bucket of [data.buckets[3], data.buckets.total]) {
      expect(bucket).toEqual({
        matches: 1,
        rounds: 3,
        wins: 1,
        dealIns: 1,
        riichis: 1,
        rankSum: 2,
        winPointsSum: 8000,
        recentRanks: [2],
      })
    }
    expect(data.buckets[4]).toBeUndefined()
  })

  test('원래 자료를 고치지 않는다', () => {
    const before = addMatch(EMPTY_STATS, outcome('free', 1, [QUIET]))
    const snapshot = JSON.stringify(before)
    addMatch(before, outcome('free', 4, [WIN]))
    expect(JSON.stringify(before)).toBe(snapshot)
  })

  test('최근 순위는 새것이 앞, 10대국까지만', () => {
    let data = EMPTY_STATS
    const ranks = [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4] as const
    for (const rank of ranks) data = addMatch(data, outcome(5, rank, [QUIET]))
    expect(data.buckets[5]?.recentRanks).toEqual([4, 3, 2, 1, 4, 3, 2, 1, 4, 3])
    expect(data.buckets[5]?.matches).toBe(ranks.length)
  })

  test('전체의 최근 순위는 단계와 상관없이 끝낸 순서', () => {
    const data = addMatch(addMatch(EMPTY_STATS, outcome(1, 4, [QUIET])), outcome(6, 1, [QUIET]))
    expect(data.buckets.total?.recentRanks).toEqual([1, 4])
  })
})

describe('summarize — 보여 줄 비율', () => {
  test('화료율·방총률·리치율은 국 수로, 평균 순위는 대국 수로, 평균 화료 점수는 화료 수로 나눈다', () => {
    const data = addMatch(addMatch(EMPTY_STATS, outcome(2, 1, [WIN, WIN])), outcome(2, 4, [DEAL_IN, QUIET]))
    const bucket = data.buckets[2]
    if (bucket === undefined) throw new Error('2단계 기록이 없습니다')
    expect(summarize(bucket)).toEqual({
      matches: 2,
      rounds: 4,
      winRate: 0.5,
      dealInRate: 0.25,
      riichiRate: 0.5,
      averageRank: 2.5,
      averageWinPoints: 8000,
      recentRanks: [4, 1],
    })
  })

  test('나눌 수가 0 이면 비율은 null(0% 와 구분한다)', () => {
    const bucket = addMatch(EMPTY_STATS, outcome(1, 3, [])).buckets[1]
    if (bucket === undefined) throw new Error('1단계 기록이 없습니다')
    const summary = summarize(bucket)
    expect(summary.winRate).toBeNull()
    expect(summary.averageWinPoints).toBeNull()
    expect(summary.averageRank).toBe(3)
  })
})
