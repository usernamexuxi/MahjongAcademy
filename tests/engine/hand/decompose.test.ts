import { describe, expect, test } from 'vitest'
import { toCounts } from '../../../src/engine/hand/counts'
import { blockOf, decomposeStandard, isChiitoi, isKokushi, type Decomposition } from '../../../src/engine/hand/decompose'
import { parseKinds } from '../../../src/engine/tiles/notation'
import { randomCompleteCounts } from './handGen'

const decompose = (notation: string) => decomposeStandard(toCounts(parseKinds(notation)))

function rebuild(d: Decomposition): number[] {
  const counts = new Array<number>(34).fill(0)
  const add = (k: number) => {
    counts[k] = (counts[k] ?? 0) + 1
  }
  add(d.pair)
  add(d.pair)
  for (const b of d.blocks) {
    const kinds = b.type === 'koutsu' ? [b.first, b.first, b.first] : [b.first, b.first + 1, b.first + 2]
    kinds.forEach(add)
  }
  return counts
}

describe('toCounts', () => {
  test('kind 별 장수 34칸 배열을 만든다', () => {
    const counts = toCounts(parseKinds('112m7z'))
    expect(counts).toHaveLength(34)
    expect(counts[0]).toBe(2)
    expect(counts[1]).toBe(1)
    expect(counts[33]).toBe(1)
  })
})

describe('decomposeStandard', () => {
  test('111222333m 은 커쯔 셋 / 슌쯔 셋 두 가지로 분해된다', () => {
    const result = decompose('111222333m456p77s')
    expect(result).toHaveLength(2)
    expect(result).toContainEqual({
      pair: 24,
      blocks: [
        { type: 'koutsu', first: 0 },
        { type: 'koutsu', first: 1 },
        { type: 'koutsu', first: 2 },
        { type: 'shuntsu', first: 12 },
      ],
    })
    expect(result).toContainEqual({
      pair: 24,
      blocks: [
        { type: 'shuntsu', first: 0 },
        { type: 'shuntsu', first: 0 },
        { type: 'shuntsu', first: 0 },
        { type: 'shuntsu', first: 12 },
      ],
    })
  })

  test('자패 커쯔와 머리를 가진 완성형은 한 가지로 분해된다', () => {
    expect(decompose('123m456p789s11122z')).toEqual([
      {
        pair: 28,
        blocks: [
          { type: 'shuntsu', first: 0 },
          { type: 'shuntsu', first: 12 },
          { type: 'shuntsu', first: 24 },
          { type: 'koutsu', first: 27 },
        ],
      },
    ])
  })

  test('11112222333344m 은 중복 없이 세 가지로 분해된다', () => {
    expect(decompose('11112222333344m')).toHaveLength(3)
  })

  test('울음 1개의 닫힌 11장도 분해한다', () => {
    expect(decompose('123m456p789s11z')).toEqual([
      {
        pair: 27,
        blocks: [
          { type: 'shuntsu', first: 0 },
          { type: 'shuntsu', first: 12 },
          { type: 'shuntsu', first: 24 },
        ],
      },
    ])
  })

  test('완성되지 않은 손은 빈 배열이다', () => {
    expect(decompose('123m456p789s12345z')).toEqual([])
  })

  test('장수가 3n+2 가 아니면 예외를 던진다', () => {
    expect(() => decompose('123m456p789s1234z')).toThrow(Error)
  })

  test('같은 입력은 같은 순서로 돌려준다', () => {
    expect(decompose('11112222333344m')).toEqual(decompose('11112222333344m'))
  })

  test('무작위 완성형: 분해는 하나 이상, 서로 다르고, 각각 원래 손을 그대로 재구성한다', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const counts = randomCompleteCounts(seed)
      const result = decomposeStandard(counts)
      expect(result.length).toBeGreaterThan(0)
      expect(new Set(result.map((d) => JSON.stringify(d))).size).toBe(result.length)
      for (const d of result) expect(rebuild(d)).toEqual(counts)
    }
  })
})

describe('isChiitoi / isKokushi', () => {
  test('서로 다른 일곱 쌍이면 치또이쯔다', () => {
    expect(isChiitoi(toCounts(parseKinds('1122m3344p5566s77z')))).toBe(true)
  })

  test('같은 패 4장은 두 쌍으로 치지 않는다', () => {
    expect(isChiitoi(toCounts(parseKinds('1111m3344p5566s77z')))).toBe(false)
  })

  test('요구패 13종 + 그중 하나의 쌍이면 국사무쌍이다', () => {
    expect(isKokushi(toCounts(parseKinds('19m19p19s12345677z')))).toBe(true)
  })

  test('요구패가 하나 빠지면 국사무쌍이 아니다', () => {
    expect(isKokushi(toCounts(parseKinds('19m19p11s12345677z')))).toBe(false)
  })
})

describe('blockOf', () => {
  const block = (notation: string) => blockOf(parseKinds(notation))

  test('같은 무늬 연속 3장은 슌쯔, 순서는 상관없다', () => {
    expect(block('345p')).toEqual({ type: 'shuntsu', first: 11 })
    expect(block('7s9s8s')).toEqual({ type: 'shuntsu', first: 24 })
  })

  test('똑같은 패 3장은 커쯔', () => {
    expect(block('777z')).toEqual({ type: 'koutsu', first: 33 })
    expect(block('111m')).toEqual({ type: 'koutsu', first: 0 })
  })

  test('자패 연속·무늬가 다른 연속·9에서 1로 넘어가는 것은 몸통이 아니다', () => {
    expect(block('123z')).toBeNull()
    expect(block('34m5p')).toBeNull()
    expect(block('89m1p')).toBeNull()
    expect(block('135m')).toBeNull()
    expect(block('112m')).toBeNull()
  })

  test('3장이 아니면 몸통이 아니다', () => {
    expect(block('12m')).toBeNull()
    expect(block('1111m')).toBeNull()
  })
})
