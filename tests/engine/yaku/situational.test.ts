import { describe, expect, test } from 'vitest'
import type { WinContext } from '../../../src/engine/yaku/context'
import { detectYaku } from '../../../src/engine/yaku/registry'
import type { YakuId } from '../../../src/engine/yaku/types'
import { standardCtx } from './ctx'

const idsOf = (ctx: WinContext): YakuId[] => detectYaku(ctx).map((yaku) => yaku.id)
const HAND = '234m567p345s678s99s'
const WIN = '7s'

describe('해저로월 · 하저로어', () => {
  test('해저패를 쯔모하면 해저 1판', () => {
    expect(idsOf(standardCtx(HAND, WIN, { haitei: true, isTsumo: true }))).toEqual(['menzenTsumo', 'haitei'])
  })

  test('해저패에 론하면 해저가 아니다', () => {
    expect(idsOf(standardCtx(HAND, WIN, { haitei: true, isTsumo: false }))).toEqual([])
  })

  test('하저패에 론하면 하저 1판', () => {
    expect(idsOf(standardCtx(HAND, WIN, { houtei: true, isTsumo: false }))).toEqual(['houtei'])
  })

  test('하저패를 쯔모하면 하저가 아니다', () => {
    expect(idsOf(standardCtx(HAND, WIN, { houtei: true, isTsumo: true }))).not.toContain('houtei')
  })

  test('울어도 해저는 성립한다', () => {
    const ctx = standardCtx('567p345s678s99s', WIN, {
      haitei: true,
      isTsumo: true,
      melds: [{ type: 'chi', tiles: '234m' }],
    })
    expect(detectYaku(ctx)).toContainEqual({ id: 'haitei', han: 1, yakuman: 0 })
  })
})

describe('영상개화 · 창깡', () => {
  test('깡 직후 쯔모 화료는 영상개화 1판', () => {
    expect(idsOf(standardCtx(HAND, WIN, { rinshan: true, isTsumo: true }))).toEqual(['menzenTsumo', 'rinshan'])
  })

  test('영상 표시가 있어도 론이면 불성립', () => {
    expect(idsOf(standardCtx(HAND, WIN, { rinshan: true, isTsumo: false }))).toEqual([])
  })

  test('깡한 패에 론하면 창깡 1판', () => {
    expect(idsOf(standardCtx(HAND, WIN, { chankan: true, isTsumo: false }))).toEqual(['chankan'])
  })

  test('창깡 표시가 있어도 쯔모면 불성립', () => {
    expect(idsOf(standardCtx(HAND, WIN, { chankan: true, isTsumo: true }))).not.toContain('chankan')
  })

  test('상황 표시가 모두 꺼져 있으면 상황역이 없다', () => {
    expect(idsOf(standardCtx(HAND, WIN, { isTsumo: true }))).toEqual(['menzenTsumo'])
  })
})
