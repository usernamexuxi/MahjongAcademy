import { describe, expect, it } from 'vitest'
import { calcFu } from '../../../src/engine/scoring/fu'
import type { WinContext } from '../../../src/engine/yaku/context'
import { detectYaku } from '../../../src/engine/yaku/registry'
import { chiitoiCtx, standardCtx } from '../yaku/ctx'

const EAST = 27

function fuOf(ctx: WinContext): ReturnType<typeof calcFu> {
  return calcFu(
    ctx,
    detectYaku(ctx).map((yaku) => yaku.id),
  )
}

function hasLabel(result: ReturnType<typeof calcFu>, label: string): boolean {
  return result.items.some((item) => item.label === label)
}

describe('calcFu — 브리프 값', () => {
  it('핑후 쯔모는 20부', () => {
    const ctx = standardCtx('123m456m456p678s99s', '4m', { isTsumo: true })
    expect(detectYaku(ctx).map((y) => y.id)).toContain('pinfu')
    expect(fuOf(ctx).total).toBe(20)
    expect(hasLabel(fuOf(ctx), 'tsumo')).toBe(false)
  })

  it('핑후 론은 30부', () => {
    expect(fuOf(standardCtx('123m456m456p678s99s', '4m')).total).toBe(30)
  })

  it('치또이는 25부(올림 없음)', () => {
    const result = fuOf(chiitoiCtx('1122m3344p5566s77z', '7z'))
    expect(result).toEqual({ total: 25, items: [{ label: 'chiitoi', fu: 25 }] })
  })

  it('울음 20부형 론은 30부', () => {
    const ctx = standardCtx('456p678s234s55p', '6p', { melds: [{ type: 'chi', tiles: '123m' }] })
    const result = fuOf(ctx)
    expect(result.total).toBe(30)
    expect(result.items).toEqual([
      { label: 'base', fu: 20 },
      { label: 'openPinfuMin', fu: 10 },
    ])
  })

  it('멘젠 론 간짱 단순패 몸통만 → 20+10+2 = 32 → 40', () => {
    const result = fuOf(standardCtx('234m456p678s345s77s', '4s'))
    expect(result.items).toEqual([
      { label: 'base', fu: 20 },
      { label: 'menzenRon', fu: 10 },
      { label: 'waitKanchan', fu: 2 },
      { label: 'roundUp', fu: 8 },
    ])
    expect(result.total).toBe(40)
  })
})

describe('calcFu — 추가 값', () => {
  it('멘젠 론 9m 안커 + 간짱 → 20+10+8+2 = 40 (올림 항목 없음)', () => {
    const result = fuOf(standardCtx('999m234p456p345s77s', '4s'))
    expect(result.total).toBe(40)
    expect(result.items).toContainEqual({ label: 'closedKoutsuYaochu', fu: 8 })
    expect(hasLabel(result, 'roundUp')).toBe(false)
  })

  it('중 퐁 + 양면 쯔모 → 20+2+4 = 26 → 30', () => {
    const ctx = standardCtx('234m456p678s55s', '4m', { isTsumo: true, melds: [{ type: 'pon', tiles: '777z' }] })
    const result = fuOf(ctx)
    expect(result.items).toContainEqual({ label: 'tsumo', fu: 2 })
    expect(result.items).toContainEqual({ label: 'openKoutsuYaochu', fu: 4 })
    expect(result.total).toBe(30)
  })

  it('연풍패 머리는 4부가 아니라 2부 → 20+10+2 = 32 → 40', () => {
    const ctx = standardCtx('234m456p678s345s11z', '3s', { seatWind: EAST, roundWind: EAST })
    const result = fuOf(ctx)
    expect(result.items).toContainEqual({ label: 'pairYakuhai', fu: 2 })
    expect(result.total).toBe(40)
  })

  it('삼원패 머리 + 변짱 론 → 20+10+2+2 = 34 → 40', () => {
    const result = fuOf(standardCtx('123m456p678s345s55z', '3m'))
    expect(result.items).toContainEqual({ label: 'pairYakuhai', fu: 2 })
    expect(result.items).toContainEqual({ label: 'waitPenchan', fu: 2 })
    expect(result.total).toBe(40)
  })

  it('객풍패(남) 머리는 부가 없다', () => {
    const ctx = standardCtx('234m456p678s345s22z', '3s', { seatWind: EAST, roundWind: EAST })
    expect(hasLabel(fuOf(ctx), 'pairYakuhai')).toBe(false)
  })

  it('단기 론 → 20+10+2 = 32 → 40', () => {
    const result = fuOf(standardCtx('234m456p678s345s88p', '8p'))
    expect(result.items).toContainEqual({ label: 'waitTanki', fu: 2 })
    expect(result.total).toBe(40)
  })

  it('론으로 완성한 닫힌 커쯔는 밍커 2부 (샤보 대기는 0부)', () => {
    const result = fuOf(standardCtx('222m456p678s345s88p', '2m'))
    expect(result.items).toEqual([
      { label: 'base', fu: 20 },
      { label: 'menzenRon', fu: 10 },
      { label: 'openKoutsuSimple', fu: 2 },
      { label: 'roundUp', fu: 8 },
    ])
  })

  it('동 안깡 + 양면 쯔모 → 20+2+32 = 54 → 60', () => {
    const ctx = standardCtx('234m456p678s55s', '4m', { isTsumo: true, melds: [{ type: 'ankan', tiles: '1111z' }] })
    const result = fuOf(ctx)
    expect(result.items).toContainEqual({ label: 'closedKanYaochu', fu: 32 })
    expect(result.total).toBe(60)
  })

  it('2m 명깡 + 양면 론(멘젠 아님) → 20+8 = 28 → 30', () => {
    const ctx = standardCtx('234m456p678s55s', '4m', { melds: [{ type: 'minkan', tiles: '2222m' }] })
    const result = fuOf(ctx)
    expect(result.items).toContainEqual({ label: 'openKanSimple', fu: 8 })
    expect(hasLabel(result, 'menzenRon')).toBe(false)
    expect(result.total).toBe(30)
  })
})
