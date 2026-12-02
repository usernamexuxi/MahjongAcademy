import { describe, expect, test } from 'vitest'
import { createRng, shuffle } from '../../../src/engine/tiles/rng'

const draw = (rng: () => number, n: number) => Array.from({ length: n }, () => rng())

describe('createRng', () => {
  test('같은 시드는 같은 수열을 만든다', () => {
    expect(draw(createRng(42), 10)).toEqual(draw(createRng(42), 10))
  })

  test('다른 시드는 다른 수열을 만든다', () => {
    expect(draw(createRng(42), 10)).not.toEqual(draw(createRng(43), 10))
  })

  test('값은 [0,1) 범위다', () => {
    for (const v of draw(createRng(7), 1000)) {
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})

describe('shuffle', () => {
  test('원본을 바꾸지 않고 같은 원소의 순열을 돌려준다', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8]
    const out = shuffle(items, createRng(1))
    expect(items).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect([...out].sort((a, b) => a - b)).toEqual(items)
  })

  test('같은 시드는 같은 순서다', () => {
    const items = Array.from({ length: 20 }, (_, i) => i)
    expect(shuffle(items, createRng(5))).toEqual(shuffle(items, createRng(5)))
  })
})
