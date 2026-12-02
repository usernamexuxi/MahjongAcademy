import { describe, expect, test } from 'vitest'
import { parseKinds, parseTiles } from '../../../src/engine/tiles/notation'
import { doraOf, isHonor, isTerminal, isYaochu, numberOf, suitOf } from '../../../src/engine/tiles/tile'

describe('parseKinds', () => {
  test('요구패 전체 표기를 kind로 바꾼다', () => {
    expect(parseKinds('19m19p19s1234567z')).toEqual([0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33])
  })

  test('0은 5의 kind로 바뀐다', () => {
    expect(parseKinds('0m0p0s')).toEqual([4, 13, 22])
  })

  test.each(['0z', '8z', '9z', '123', 'm', '1x', '12m3', '1 m'])('잘못된 표기 %s는 예외를 던진다', (bad) => {
    expect(() => parseKinds(bad)).toThrow(Error)
  })
})

describe('parseTiles', () => {
  test('빨간 5는 red, 같은 kind의 id는 서로 다르다', () => {
    const tiles = parseTiles('0m5m')
    expect(tiles[0]?.red).toBe(true)
    expect(tiles[1]?.red).toBe(false)
    expect(tiles.map((t) => t.kind)).toEqual([4, 4])
    expect(tiles[0]?.id).toBe(16)
    expect(tiles[0]?.id).not.toBe(tiles[1]?.id)
  })

  test('빨간 5가 뒤에 와도 빨간 복사본을 받는다', () => {
    const tiles = parseTiles('55m0m')
    expect(tiles.map((t) => t.red)).toEqual([false, false, true])
    expect(new Set(tiles.map((t) => t.id)).size).toBe(3)
  })

  test('같은 kind를 5장 쓰면 예외를 던진다', () => {
    expect(() => parseTiles('11111m')).toThrow(Error)
  })

  test('0m과 5m을 합쳐 4장까지는 허용한다', () => {
    expect(parseTiles('0555m')).toHaveLength(4)
  })

  test('일반 5 네 장은 모두 red:false이고 id가 서로 다르다', () => {
    const tiles = parseTiles('5555m')
    expect(tiles).toHaveLength(4)
    expect(tiles.every((t) => !t.red)).toBe(true)
    expect(new Set(tiles.map((t) => t.id)).size).toBe(4)
  })

  test('0과 일반 5 네 장을 함께 쓰면 예외를 던진다', () => {
    expect(() => parseTiles('05555m')).toThrow(Error)
  })

  test('자패 id는 kind*4 + 순번이다', () => {
    expect(parseTiles('77z').map((t) => t.id)).toEqual([33 * 4, 33 * 4 + 1])
  })
})

describe('tile helpers', () => {
  test('doraOf', () => {
    expect(doraOf(8)).toBe(0)
    expect(doraOf(30)).toBe(27)
    expect(doraOf(33)).toBe(31)
    expect(doraOf(0)).toBe(1)
    expect(doraOf(27)).toBe(28)
    expect(doraOf(31)).toBe(32)
  })

  test('suitOf / numberOf / 분류', () => {
    expect(suitOf(0)).toBe('m')
    expect(suitOf(13)).toBe('p')
    expect(suitOf(26)).toBe('s')
    expect(suitOf(27)).toBe('z')
    expect(numberOf(4)).toBe(5)
    expect(numberOf(27)).toBe(1)
    expect(numberOf(33)).toBe(7)
    expect(isHonor(27)).toBe(true)
    expect(isHonor(26)).toBe(false)
    expect(isTerminal(0)).toBe(true)
    expect(isTerminal(8)).toBe(true)
    expect(isTerminal(4)).toBe(false)
    expect(isTerminal(27)).toBe(false)
    expect(isYaochu(27)).toBe(true)
    expect(isYaochu(18)).toBe(true)
    expect(isYaochu(19)).toBe(false)
  })
})
