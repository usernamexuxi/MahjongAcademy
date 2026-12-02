import { describe, expect, test } from 'vitest'
import { toCounts, type Counts } from '../../../src/engine/hand/counts'
import { shanten } from '../../../src/engine/hand/shanten'
import { parseKinds } from '../../../src/engine/tiles/notation'
import { randomCompleteCounts, randomCounts, withDelta } from './handGen'
import { referenceStandardShanten } from './referenceShanten'

const of = (notation: string, meldCount = 0) => shanten(toCounts(parseKinds(notation)), meldCount)

describe('shanten', () => {
  test('1~9m + 1234p 은 텐파이다', () => {
    expect(of('123456789m1234p').min).toBe(0)
  })

  test('국사무쌍 13면 대기는 kokushi 0', () => {
    expect(of('19m19p19s1234567z').kokushi).toBe(0)
  })

  test('치또이쯔 단기는 chiitoi 0', () => {
    expect(of('1122m3344p5566s7z').chiitoi).toBe(0)
  })

  test('123m456p789s1234z 는 일반형 2샹텐', () => {
    expect(of('123m456p789s1234z').standard).toBe(2)
  })

  test('14장 완성형은 -1', () => {
    expect(of('123m456p789s11122z').min).toBe(-1)
  })

  test('울음 1개 + 손 10장 텐파이', () => {
    expect(of('123m456p78s11z', 1).standard).toBe(0)
  })

  test('울음이 있으면 치또이쯔·국사무쌍은 Infinity', () => {
    const result = of('123m456p78s11z', 1)
    expect(result.chiitoi).toBe(Infinity)
    expect(result.kokushi).toBe(Infinity)
    expect(result.min).toBe(0)
  })

  test('서로 무관한 13장: 일반형 8, 치또이쯔 6, 국사무쌍 7', () => {
    expect(of('147m258p369s1234z')).toEqual({ standard: 8, chiitoi: 6, kokushi: 7, min: 6 })
  })

  test('같은 패 4장은 치또이쯔에서 한 쌍뿐이다', () => {
    expect(of('1111m2233p4455s6z').chiitoi).toBe(2)
    expect(of('11112222333344m').chiitoi).toBe(5)
  })

  test('11112222333344m 은 일반형으로 완성이다', () => {
    expect(of('11112222333344m').standard).toBe(-1)
  })

  test('5장째 패를 기다리는 꼴은 텐파이가 아니다', () => {
    expect(of('123456789m1111p').standard).toBe(1)
    expect(of('1111m', 3).standard).toBe(1)
  })

  test('울음 4개 단기는 텐파이', () => {
    expect(of('1m', 4).standard).toBe(0)
  })

  test('장수가 울음 수와 맞지 않으면 예외를 던진다', () => {
    expect(() => of('123m', 0)).toThrow(Error)
    expect(() => of('123456789m1234p', 1)).toThrow(Error)
  })

  test('같은 패 4장이 없는 손에서는 고전 공식과 같다 (울음 0~3개, 무작위·완성형 근처)', () => {
    let compared = 0
    for (let seed = 1; seed <= 300; seed++) {
      const complete = randomCompleteCounts(seed)
      const nearComplete = withDelta(complete, complete.findIndex((c) => c > 0), -1)
      const hands: [Counts, number][] = [
        [randomCounts(seed, 13), 0],
        [randomCounts(seed, 14), 0],
        [nearComplete, 0],
        ...[1, 2, 3].map((meld): [Counts, number] => [randomCounts(seed, 13 - 3 * meld), meld]),
      ]
      for (const [counts, meld] of hands.filter(([c]) => c.every((n) => n < 4))) {
        expect(shanten(counts, meld).standard).toBe(referenceStandardShanten(counts, 4 - meld))
        compared++
      }
    }
    expect(compared).toBeGreaterThan(1000)
  })

  test('대조 기준 공식은 5장째 대기를 텐파이로 잘못 세지만 이 모듈은 그렇지 않다', () => {
    const counts = toCounts(parseKinds('123456789m1111p'))
    expect(referenceStandardShanten(counts, 4)).toBe(0)
    expect(shanten(counts, 0).standard).toBe(1)
  })

  test('14장 샹텐 = 한 장 버린 13장 샹텐의 최솟값', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const counts = randomCounts(seed, 14)
      const discards = counts.flatMap((c, k) => (c > 0 ? [k] : []))
      const best = Math.min(...discards.map((k) => shanten(withDelta(counts, k, -1), 0).min))
      expect(shanten(counts, 0).min).toBe(best)
    }
  })

  test('13장 샹텐 - 1 = 한 장 더한 14장 샹텐의 최솟값', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const counts = randomCounts(seed, 13)
      const draws = counts.flatMap((c, k) => (c < 4 ? [k] : []))
      const best = Math.min(...draws.map((k) => shanten(withDelta(counts, k, 1), 0).min))
      expect(best).toBe(shanten(counts, 0).min - 1)
    }
  })
})
