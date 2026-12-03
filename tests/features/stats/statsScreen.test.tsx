import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { StatsScreen } from '../../../src/features/stats'
import { addMatch, EMPTY_STATS } from '../../../src/features/stats/model/statsReducer'
import { statsCards } from '../../../src/features/stats/model/statsRows'
import { ko } from '../../../src/shared/i18n/ko'

describe('statsCards — 보여 줄 칸과 줄', () => {
  test('기록이 있는 칸만 전체 → 단계 → 자유 대국 순서', () => {
    const quiet = { won: false, winPoints: 0, dealtIn: false, riichi: false }
    let data = addMatch(EMPTY_STATS, { level: 'free', rank: 1, rounds: [quiet] })
    data = addMatch(data, { level: 3, rank: 2, rounds: [{ ...quiet, won: true, winPoints: 2000 }] })
    const cards = statsCards(data)
    expect(cards.map((card) => card.title)).toEqual([ko.stats.buckets.total, ko.stats.buckets.level(3), ko.stats.buckets.free])
    const free = cards[2]?.rows
    expect(free?.find((row) => row.key === 'winRate')?.value).toBe(ko.stats.percent(0))
    expect(free?.find((row) => row.key === 'averageWinPoints')?.value).toBe(ko.stats.none)
    expect(cards[0]?.rows.find((row) => row.key === 'recentRanks')?.value).toBe(ko.stats.ranks([2, 1]))
  })

  test('빈 기록이면 칸이 없다', () => {
    expect(statsCards(EMPTY_STATS)).toEqual([])
  })
})

describe('StatsScreen', () => {
  test('저장소가 없는 환경에서도 그려지고, 저장할 수 없다고 알린다', () => {
    const html = renderToStaticMarkup(<StatsScreen onBack={() => undefined} />)
    expect(html).toContain(ko.stats.title)
    expect(html).toContain(ko.stats.unavailable)
    expect(html).toContain(ko.stats.empty)
    expect(html).not.toContain(ko.stats.reset)
  })
})
