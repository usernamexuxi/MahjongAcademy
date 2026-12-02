import { describe, expect, test } from 'vitest'
import { toCounts, type Counts } from '../../../src/engine/hand/counts'
import { shanten } from '../../../src/engine/hand/shanten'
import { ukeire, waits } from '../../../src/engine/hand/waits'
import { parseKinds } from '../../../src/engine/tiles/notation'
import { randomCompleteCounts, randomCounts, withDelta } from './handGen'

const countsOf = (notation: string) => toCounts(parseKinds(notation))
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const NO_VISIBLE: Counts = new Array<number>(34).fill(0)

describe('waits', () => {
  test('123456789m1234p 은 1통·4통 대기', () => {
    expect(waits(countsOf('123456789m1234p'), 0)).toEqual([9, 12])
  })

  test('구련보등 1112345678999m 은 9면 대기', () => {
    expect(waits(countsOf('1112345678999m'), 0)).toEqual(range(0, 8))
  })

  test('국사무쌍 13면 대기', () => {
    expect(waits(countsOf('19m19p19s1234567z'), 0)).toEqual([0, 8, 9, 17, 18, 26, ...range(27, 33)])
  })

  test('치또이쯔 단기는 중 대기', () => {
    expect(waits(countsOf('1122m3344p5566s7z'), 0)).toEqual([33])
  })

  test('울음 1개 + 손 10장은 6삭·9삭 대기', () => {
    expect(waits(countsOf('123m456p78s11z'), 1)).toEqual([23, 26])
  })

  test('손에 4장 있는 패는 대기에서 뺀다', () => {
    expect(waits(countsOf('123456789m1111p'), 0)).toEqual([])
    expect(waits(countsOf('1111m'), 3)).toEqual([])
    expect(waits(countsOf('1m'), 4)).toEqual([0])
  })

  test('노텐이면 빈 배열', () => {
    expect(waits(countsOf('123m456p789s1234z'), 0)).toEqual([])
  })

  test('완성형에서 한 장 뺀 손은 그 패를 기다린다', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const complete = randomCompleteCounts(seed)
      const removed = complete.findIndex((c) => c > 0)
      expect(waits(withDelta(complete, removed, -1), 0)).toContain(removed)
    }
  })

  test('min === 0 ⇔ 대기가 있다, 각 대기패를 더하면 min === -1', () => {
    const fixed = ['123456789m1234p', '1112345678999m', '19m19p19s1234567z', '1122m3344p5566s7z', '123456789m1111p']
    const fromComplete = range(1, 80).map((seed) => {
      const complete = randomCompleteCounts(seed)
      return withDelta(complete, complete.findLastIndex((c) => c > 0), -1)
    })
    const hands = [...fixed.map(countsOf), ...fromComplete, ...range(1, 80).map((seed) => randomCounts(seed, 13))]
    for (const counts of hands) {
      const result = waits(counts, 0)
      expect(shanten(counts, 0).min === 0).toBe(result.length > 0)
      for (const w of result) expect(shanten(withDelta(counts, w, 1), 0).min).toBe(-1)
    }
  })
})

describe('ukeire', () => {
  test('1샹텐: 간짱을 채우는 2통, 머리를 만드는 백·발', () => {
    expect(ukeire(countsOf('123456789m13p56z'), 0, NO_VISIBLE)).toEqual([
      { kind: 10, remaining: 4 },
      { kind: 31, remaining: 3 },
      { kind: 32, remaining: 3 },
    ])
  })

  test('보이는 패만큼 남은 장수가 줄어든다', () => {
    const visible = withDelta(NO_VISIBLE, 10, 3)
    expect(ukeire(countsOf('123456789m13p56z'), 0, visible)[0]).toEqual({ kind: 10, remaining: 1 })
  })

  test('텐파이의 유효패는 대기패와 같다', () => {
    const counts = countsOf('1112345678999m')
    expect(ukeire(counts, 0, NO_VISIBLE).map((u) => u.kind)).toEqual(waits(counts, 0))
  })

  test('손과 보이는 패가 4장을 넘으면 예외를 던진다', () => {
    const visible = withDelta(NO_VISIBLE, 10, 5)
    expect(() => ukeire(countsOf('123456789m13p56z'), 0, visible)).toThrow(Error)
  })
})
