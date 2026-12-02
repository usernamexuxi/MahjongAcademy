import { describe, expect, test } from 'vitest'
import type { WinContext } from '../../../src/engine/yaku/context'
import { detectYaku } from '../../../src/engine/yaku/registry'
import type { YakuId } from '../../../src/engine/yaku/types'
import { chiitoiCtx, standardCtx } from './ctx'

const idsOf = (ctx: WinContext): YakuId[] => detectYaku(ctx).map((yaku) => yaku.id)
const hanOf = (ctx: WinContext, id: YakuId): number | undefined => detectYaku(ctx).find((yaku) => yaku.id === id)?.han

describe('삼색동순', () => {
  test('멘젠이면 2판, 울면 1판이다', () => {
    expect(hanOf(standardCtx('123m123p123s456m99p', '6m'), 'sanshoku')).toBe(2)
    const open = standardCtx('123m123p456m99p', '6m', { melds: [{ type: 'chi', tiles: '123s' }] })
    expect(hanOf(open, 'sanshoku')).toBe(1)
  })

  test('한 무늬가 다른 숫자면 성립하지 않는다', () => {
    expect(idsOf(standardCtx('123m123p234s456m99p', '6m'))).not.toContain('sanshoku')
  })
})

describe('삼색동각', () => {
  test('세 무늬 같은 숫자 커쯔는 멘젠이어도 울어도 2판이다', () => {
    expect(hanOf(standardCtx('222m222p222s456m99p', '6m'), 'sanshokuDoukou')).toBe(2)
    const open = standardCtx('222m222p456m99p', '6m', { melds: [{ type: 'pon', tiles: '222s' }] })
    expect(hanOf(open, 'sanshokuDoukou')).toBe(2)
  })

  test('깡쯔도 커쯔로 센다', () => {
    const ctx = standardCtx('222m222p456m99p', '6m', { melds: [{ type: 'minkan', tiles: '2222s' }] })
    expect(idsOf(ctx)).toContain('sanshokuDoukou')
  })

  test('두 무늬뿐이면 성립하지 않는다', () => {
    expect(idsOf(standardCtx('222m222p333s456m99p', '6m'))).not.toContain('sanshokuDoukou')
  })

  test('자패 커쯔는 세 번째 무늬로 세지 않는다', () => {
    expect(idsOf(standardCtx('111m111p111z456m99p', '6m'))).not.toContain('sanshokuDoukou')
    expect(idsOf(standardCtx('222m222p222z456m99p', '6m'))).not.toContain('sanshokuDoukou')
  })
})

describe('일기통관', () => {
  test('멘젠이면 2판, 울면 1판이다', () => {
    expect(hanOf(standardCtx('123456789m234p55s', '5m'), 'ittsu')).toBe(2)
    const open = standardCtx('123789m234p55s', '5s', { melds: [{ type: 'chi', tiles: '456m' }] })
    expect(hanOf(open, 'ittsu')).toBe(1)
  })

  test('무늬가 섞이면 성립하지 않는다', () => {
    expect(idsOf(standardCtx('123456m789p234p55s', '5s'))).not.toContain('ittsu')
  })
})

describe('삼암각', () => {
  const hand = '111m222p333s456m99p'

  test('셋째 커쯔를 쯔모로 완성하면 성립한다', () => {
    expect(hanOf(standardCtx(hand, '3s', { isTsumo: true }), 'sanankou')).toBe(2)
  })

  test('셋째 커쯔를 론으로 완성하면 밍커라 성립하지 않는다', () => {
    expect(idsOf(standardCtx(hand, '3s'))).not.toContain('sanankou')
  })

  test('론이어도 슌쯔로 완성했으면 커쯔 셋이 모두 안커다', () => {
    expect(idsOf(standardCtx(hand, '6m'))).toContain('sanankou')
  })

  test('안깡도 안커로 센다', () => {
    const ctx = standardCtx('111m222p456m99p', '6m', { melds: [{ type: 'ankan', tiles: '3333s' }] })
    expect(idsOf(ctx)).toContain('sanankou')
  })

  test('울어서 만든 커쯔는 안커가 아니다', () => {
    const ctx = standardCtx('111m222p456m99p', '6m', { melds: [{ type: 'pon', tiles: '333s' }] })
    expect(idsOf(ctx)).not.toContain('sanankou')
  })
})

describe('삼깡쯔', () => {
  const kans = [
    { type: 'ankan' as const, tiles: '1111m' },
    { type: 'ankan' as const, tiles: '2222p' },
    { type: 'minkan' as const, tiles: '3333s' },
  ]

  test('깡 셋이면 울었어도 2판이다', () => {
    expect(hanOf(standardCtx('456m99p', '6m', { melds: kans }), 'sankantsu')).toBe(2)
  })

  test('깡 둘이면 성립하지 않는다', () => {
    const twoKansAndPon = [...kans.slice(0, 2), { type: 'pon' as const, tiles: '333s' }]
    expect(idsOf(standardCtx('456m99p', '6m', { melds: twoKansAndPon }))).not.toContain('sankantsu')
  })
})

describe('또이또이', () => {
  test('커쯔만이면 멘젠 2판, 울어도 2판이다', () => {
    expect(hanOf(standardCtx('111m222p333s444s55m', '4s'), 'toitoi')).toBe(2)
    const open = standardCtx('111m222p333s55m', '5m', { melds: [{ type: 'pon', tiles: '444s' }] })
    expect(hanOf(open, 'toitoi')).toBe(2)
  })

  test('슌쯔가 하나라도 있으면 성립하지 않는다', () => {
    expect(idsOf(standardCtx('111m222p333s456s55m', '5m'))).not.toContain('toitoi')
  })

  test('치또이 모양에는 성립하지 않는다', () => {
    expect(idsOf(chiitoiCtx('1122m3344p5566s77z', '7z'))).not.toContain('toitoi')
  })
})

describe('량페코', () => {
  const hand = '112233m445566p77s'

  test('이페코 두 벌은 멘젠 3판이고 이페코는 함께 세지 않는다', () => {
    const ctx = standardCtx(hand, '7s')
    expect(hanOf(ctx, 'ryanpeikou')).toBe(3)
    expect(idsOf(ctx)).not.toContain('iipeikou')
    expect(idsOf(ctx)).not.toContain('chiitoitsu')
  })

  test('한 벌뿐이면 이페코만 성립한다', () => {
    const ids = idsOf(standardCtx('112233m456p789s55p', '5p'))
    expect(ids).toContain('iipeikou')
    expect(ids).not.toContain('ryanpeikou')
  })

  test('울면 성립하지 않는다', () => {
    const ctx = standardCtx('123m456p456p77s', '7s', { melds: [{ type: 'chi', tiles: '123m' }] })
    expect(idsOf(ctx)).not.toContain('ryanpeikou')
  })
})

describe('치또이쯔', () => {
  test('일곱 쌍은 멘젠 2판이다', () => {
    const found = detectYaku(chiitoiCtx('1122m3344p5566s77z', '7z'))
    expect(found.map((yaku) => [yaku.id, yaku.han])).toEqual([['chiitoitsu', 2]])
  })

  test('표준 모양에는 성립하지 않는다', () => {
    expect(idsOf(standardCtx('112233m445566p77s', '7s'))).not.toContain('chiitoitsu')
  })
})
