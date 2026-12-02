import { describe, expect, it } from 'vitest'
import type { Seat } from '../../../src/engine/game/types'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { basePoints, payments, type PaymentInput } from '../../../src/engine/scoring/points'

const WINNER: Seat = 1
const DEALER: Seat = 0
const DISCARDER: Seat = 2
const LIABLE: Seat = 3

function base(han: number, fu: number): number {
  return basePoints(han, fu, STANDARD_RULES).base
}

function pay(points: number, overrides: Partial<PaymentInput>): Record<Seat, number> {
  const isDealer = overrides.isDealer ?? false
  return payments({
    base: points,
    isDealer,
    isTsumo: false,
    winner: isDealer ? DEALER : WINNER,
    dealer: DEALER,
    discarder: overrides.isTsumo === true ? null : DISCARDER,
    honba: 0,
    liable: null,
    ...overrides,
  })
}

function ron(points: number, overrides: Partial<PaymentInput> = {}): Record<Seat, number> {
  return pay(points, { ...overrides, isTsumo: false })
}

function tsumo(points: number, overrides: Partial<PaymentInput> = {}): Record<Seat, number> {
  return pay(points, { ...overrides, isTsumo: true })
}

function sum(record: Record<Seat, number>): number {
  return record[0] + record[1] + record[2] + record[3]
}

describe('자식 론 점수표', () => {
  it.each([
    [1, 30, 1000],
    [2, 30, 2000],
    [3, 30, 3900],
    [4, 30, 7700],
    [1, 40, 1300],
    [3, 60, 7700],
    [4, 40, 8000],
    [2, 25, 1600],
    [6, 30, 12000],
    [8, 30, 16000],
    [11, 30, 24000],
    [13, 30, 32000],
  ])('%i판 %i부 → %i', (han, fu, expected) => {
    expect(ron(base(han, fu))[WINNER]).toBe(expected)
  })

  it('방총자만 낸다', () => {
    expect(ron(base(1, 30))).toEqual({ 0: 0, 1: 1000, 2: -1000, 3: 0 })
  })
})

describe('친 론 점수표', () => {
  it.each([
    [1, 30, 1500],
    [3, 30, 5800],
    [4, 30, 11600],
  ])('%i판 %i부 → %i', (han, fu, expected) => {
    expect(ron(base(han, fu), { isDealer: true })[DEALER]).toBe(expected)
  })

  it('역만 48000', () => {
    expect(ron(8000, { isDealer: true })[DEALER]).toBe(48000)
  })
})

describe('쯔모 지불', () => {
  it('자식 1판30부 → 친 500·자식 300', () => {
    expect(tsumo(base(1, 30))).toEqual({ 0: -500, 1: 1100, 2: -300, 3: -300 })
  })

  it('자식 2판20부 → 친 700·자식 400', () => {
    expect(tsumo(base(2, 20))).toEqual({ 0: -700, 1: 1500, 2: -400, 3: -400 })
  })

  it('친 4판30부 → 각 3900', () => {
    expect(tsumo(base(4, 30), { isDealer: true })).toEqual({ 0: 11700, 1: -3900, 2: -3900, 3: -3900 })
  })
})

describe('본장', () => {
  it('본장 2 론은 방총자만 +600', () => {
    expect(ron(base(1, 30), { honba: 2 })).toEqual({ 0: 0, 1: 1600, 2: -1600, 3: 0 })
  })

  it('본장 2 쯔모는 각 +200', () => {
    expect(tsumo(base(1, 30), { honba: 2 })).toEqual({ 0: -700, 1: 1700, 2: -500, 3: -500 })
  })
})

describe('책임지불', () => {
  it('대삼원 쯔모는 책임자가 전액', () => {
    expect(tsumo(8000, { liable: LIABLE })).toEqual({ 0: 0, 1: 32000, 2: 0, 3: -32000 })
  })

  it('대삼원 쯔모의 본장도 책임자가 낸다', () => {
    expect(tsumo(8000, { liable: LIABLE, honba: 1 })).toEqual({ 0: 0, 1: 32300, 2: 0, 3: -32300 })
  })

  it('대삼원 론은 방총자·책임자가 반씩, 본장은 방총자가', () => {
    expect(ron(8000, { liable: LIABLE })).toEqual({ 0: 0, 1: 32000, 2: -16000, 3: -16000 })
    expect(ron(8000, { liable: LIABLE, honba: 1 })).toEqual({ 0: 0, 1: 32300, 2: -16300, 3: -16000 })
  })

  it('방총자가 책임자 본인이면 전액을 낸다', () => {
    expect(ron(8000, { liable: DISCARDER })).toEqual({ 0: 0, 1: 32000, 2: -32000, 3: 0 })
  })
})

describe('지불 합계는 0', () => {
  it.each([
    [1, 30],
    [2, 25],
    [3, 70],
    [5, 30],
  ])('%i판 %i부', (han, fu) => {
    const points = base(han, fu)
    for (const isDealer of [false, true]) {
      expect(sum(ron(points, { isDealer, honba: 3 }))).toBe(0)
      expect(sum(tsumo(points, { isDealer, honba: 3 }))).toBe(0)
    }
  })
})

describe('basePoints 한도', () => {
  it.each([
    [4, 40, 'mangan', 2000],
    [5, 30, 'mangan', 2000],
    [6, 30, 'haneman', 3000],
    [7, 30, 'haneman', 3000],
    [8, 30, 'baiman', 4000],
    [10, 30, 'baiman', 4000],
    [11, 30, 'sanbaiman', 6000],
    [12, 30, 'sanbaiman', 6000],
    [13, 30, 'yakuman', 8000],
    [20, 30, 'yakuman', 8000],
  ])('%i판 %i부 → %s', (han, fu, limit, expected) => {
    expect(basePoints(han, fu, STANDARD_RULES)).toEqual({ base: expected, limit })
  })

  it('한도 미만이면 limit 은 null (키리아게 없음)', () => {
    expect(basePoints(4, 30, STANDARD_RULES)).toEqual({ base: 1920, limit: null })
  })
})
