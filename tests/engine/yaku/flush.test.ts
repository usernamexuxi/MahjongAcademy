import { describe, expect, test } from 'vitest'
import type { WinContext } from '../../../src/engine/yaku/context'
import { detectYaku } from '../../../src/engine/yaku/registry'
import type { YakuId } from '../../../src/engine/yaku/types'
import { standardCtx } from './ctx'

const idsOf = (ctx: WinContext): YakuId[] => detectYaku(ctx).map((yaku) => yaku.id)
const hanOf = (ctx: WinContext, id: YakuId): number | undefined => detectYaku(ctx).find((yaku) => yaku.id === id)?.han

describe('혼일색', () => {
  test('멘젠 3판, 울면 2판이다', () => {
    expect(hanOf(standardCtx('123456789m111z55z', '5z'), 'honitsu')).toBe(3)
    const open = standardCtx('456789m111z55z', '5z', { melds: [{ type: 'chi', tiles: '123m' }] })
    expect(hanOf(open, 'honitsu')).toBe(2)
  })

  test('두 무늬가 섞이면 성립하지 않는다', () => {
    expect(idsOf(standardCtx('123456m789p111z55z', '5z'))).not.toContain('honitsu')
  })

  test('자패가 없으면 혼일색이 아니라 청일색이다', () => {
    const ids = idsOf(standardCtx('123456789m234m55m', '5m'))
    expect(ids).not.toContain('honitsu')
    expect(ids).toContain('chinitsu')
  })
})

describe('청일색', () => {
  test('멘젠 6판, 울면 5판이다', () => {
    expect(hanOf(standardCtx('123456789m234m55m', '5m'), 'chinitsu')).toBe(6)
    const open = standardCtx('456789m234m55m', '5m', { melds: [{ type: 'chi', tiles: '123m' }] })
    expect(hanOf(open, 'chinitsu')).toBe(5)
  })

  test('자패가 섞이면 성립하지 않는다', () => {
    expect(idsOf(standardCtx('123456789m111z55z', '5z'))).not.toContain('chinitsu')
  })

  test('청일색이 성립하면 혼일색은 함께 세지 않는다', () => {
    expect(idsOf(standardCtx('123456789m234m55m', '5m'))).not.toContain('honitsu')
  })
})
