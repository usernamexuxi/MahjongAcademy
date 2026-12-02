import { describe, expect, test } from 'vitest'
import type { WinContext } from '../../../src/engine/yaku/context'
import { detectYaku } from '../../../src/engine/yaku/registry'
import type { YakuId } from '../../../src/engine/yaku/types'
import { chiitoiCtx, standardCtx } from './ctx'

const idsOf = (ctx: WinContext): YakuId[] => detectYaku(ctx).map((yaku) => yaku.id)
const hanOf = (ctx: WinContext, id: YakuId): number | undefined => detectYaku(ctx).find((yaku) => yaku.id === id)?.han

describe('찬타', () => {
  test('멘젠 2판, 울면 1판이다', () => {
    expect(hanOf(standardCtx('123m789p999s111z22z', '2z'), 'chanta')).toBe(2)
    const open = standardCtx('789p999s111z22z', '2z', { melds: [{ type: 'chi', tiles: '123m' }] })
    expect(hanOf(open, 'chanta')).toBe(1)
  })

  test('요구패 없는 몸통이 있으면 성립하지 않는다', () => {
    expect(idsOf(standardCtx('234m789p999s111z22z', '2z'))).not.toContain('chanta')
  })

  test('자패가 없으면 찬타가 아니라 준찬타다', () => {
    const ids = idsOf(standardCtx('123m789p123s999s11p', '1p'))
    expect(ids).toContain('junchan')
    expect(ids).not.toContain('chanta')
  })

  test('슌쯔가 없으면 찬타가 아니다', () => {
    expect(idsOf(standardCtx('111m999p111s111z22z', '2z'))).not.toContain('chanta')
  })
})

describe('준찬타', () => {
  test('멘젠 3판, 울면 2판이다', () => {
    expect(hanOf(standardCtx('123m789p123s999s11p', '1p'), 'junchan')).toBe(3)
    const open = standardCtx('789p123s999s11p', '1p', { melds: [{ type: 'chi', tiles: '123m' }] })
    expect(hanOf(open, 'junchan')).toBe(2)
  })

  test('자패가 섞이면 성립하지 않는다', () => {
    expect(idsOf(standardCtx('123m789p999s111z22z', '2z'))).not.toContain('junchan')
  })
})

describe('혼노두', () => {
  test('요구패만이면 2판이고 울어도 2판이다', () => {
    expect(hanOf(standardCtx('111m999p111s111z22z', '1z'), 'honroutou')).toBe(2)
    const open = standardCtx('111m999p111s22z', '2z', { melds: [{ type: 'pon', tiles: '111z' }] })
    expect(hanOf(open, 'honroutou')).toBe(2)
  })

  test('치또이 모양에도 성립한다', () => {
    const ids = idsOf(chiitoiCtx('1199m1199p1199s11z', '1z'))
    expect(ids).toContain('honroutou')
    expect(ids).toContain('chiitoitsu')
  })

  test('중장패가 있으면 성립하지 않는다', () => {
    expect(idsOf(standardCtx('111m999p111s222z55m', '5m'))).not.toContain('honroutou')
  })

  test('자패가 없으면 혼노두가 아니라 청노두다', () => {
    expect(idsOf(standardCtx('111m999m111p999p11s', '9m'))).not.toContain('honroutou')
  })
})

describe('소삼원', () => {
  test('삼원패 커쯔 둘과 삼원패 머리면 2판이다', () => {
    expect(hanOf(standardCtx('555z666z77z123m456p', '7z'), 'shousangen')).toBe(2)
  })

  test('머리가 삼원패가 아니면 성립하지 않는다', () => {
    expect(idsOf(standardCtx('555z666z11m123m456p', '1m'))).not.toContain('shousangen')
  })

  test('커쯔가 셋이면 소삼원이 아니라 대삼원이다', () => {
    expect(idsOf(standardCtx('555z666z777z123m55p', '5p'))).not.toContain('shousangen')
  })
})
