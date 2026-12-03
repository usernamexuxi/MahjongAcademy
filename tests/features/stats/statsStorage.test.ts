import { describe, expect, test } from 'vitest'
import { addMatch, EMPTY_STATS } from '../../../src/features/stats/model/statsReducer'
import { clearStats, loadStats, saveStats, STATS_STORAGE_KEY, type KeyValueStore } from '../../../src/features/stats/model/statsStorage'
import { parseStats } from '../../../src/features/stats/model/statsValidation'

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { items: Map<string, string> } {
  const items = new Map(Object.entries(initial))
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  }
}

function throwingStore(): KeyValueStore {
  const fail = () => {
    throw new Error('저장소를 쓸 수 없습니다')
  }
  return { getItem: fail, setItem: fail, removeItem: fail }
}

const ONE_MATCH = addMatch(EMPTY_STATS, { level: 4, rank: 2, rounds: [{ won: true, winPoints: 3900, dealtIn: false, riichi: true }] })

describe('저장소에 쓰고 읽기', () => {
  test('저장한 것을 그대로 읽는다', () => {
    const store = memoryStore()
    expect(saveStats(ONE_MATCH, store)).toBe(true)
    expect(loadStats(store)).toEqual(ONE_MATCH)
  })

  test('비어 있으면 빈 기록', () => {
    expect(loadStats(memoryStore())).toEqual(EMPTY_STATS)
  })

  test('저장소가 없거나 예외를 던져도 앱은 빈 기록으로 계속 간다', () => {
    expect(loadStats(null)).toEqual(EMPTY_STATS)
    expect(loadStats(throwingStore())).toEqual(EMPTY_STATS)
    expect(saveStats(ONE_MATCH, throwingStore())).toBe(false)
    expect(saveStats(ONE_MATCH, null)).toBe(false)
    expect(clearStats(throwingStore())).toBe(false)
  })

  test('지우면 키가 사라진다', () => {
    const store = memoryStore()
    saveStats(ONE_MATCH, store)
    expect(clearStats(store)).toBe(true)
    expect(store.items.has(STATS_STORAGE_KEY)).toBe(false)
  })
})

describe('망가진 자료는 무시한다', () => {
  test('JSON 이 아니면 빈 기록', () => {
    expect(loadStats(memoryStore({ [STATS_STORAGE_KEY]: '{깨짐' }))).toEqual(EMPTY_STATS)
  })

  test('버전이 다르거나 모양이 아니면 빈 기록', () => {
    expect(parseStats(null)).toEqual(EMPTY_STATS)
    expect(parseStats(42)).toEqual(EMPTY_STATS)
    expect(parseStats({ version: 2, buckets: {} })).toEqual(EMPTY_STATS)
    expect(parseStats({ version: 1, buckets: [] })).toEqual(EMPTY_STATS)
  })

  test('망가진 칸만 버리고 멀쩡한 칸은 살린다', () => {
    const good = ONE_MATCH.buckets[4]
    const raw = {
      version: 1,
      buckets: {
        4: good,
        total: { ...good, wins: 'many' },
        2: { ...good, recentRanks: [5] },
        3: { ...good, wins: 99 },
        5: { ...good, matches: -1 },
        6: { ...good, rankSum: 1.5 },
        unknownLevel: good,
      },
    }
    expect(parseStats(raw)).toEqual({ version: 1, buckets: { 4: good } })
  })

  test('최근 순위가 10개를 넘거나 대국 수보다 많으면 버린다', () => {
    const good = ONE_MATCH.buckets[4]
    if (good === undefined) throw new Error('4단계 기록이 없습니다')
    const tooMany = { ...good, matches: 20, recentRanks: new Array<number>(11).fill(1) }
    const moreThanMatches = { ...good, recentRanks: [1, 2] }
    expect(parseStats({ version: 1, buckets: { 4: tooMany, 5: moreThanMatches } })).toEqual(EMPTY_STATS)
  })
})
