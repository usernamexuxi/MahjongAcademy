import { describe, expect, test } from 'vitest'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import type { WinContext } from '../../../src/engine/yaku/context'
import { detectYaku, YAKU_REGISTRY } from '../../../src/engine/yaku/registry'
import type { YakuDef, YakuId } from '../../../src/engine/yaku/types'
import { chiitoiCtx, standardCtx } from './ctx'

const idsOf = (ctx: WinContext): YakuId[] => detectYaku(ctx).map((yaku) => yaku.id)
const SOUTH = 28
const WEST = 29

describe('리치 · 더블리치 · 일발 · 멘젠쯔모', () => {
  const hand = '234m567p345s678s99s'

  test('리치는 1판, 더블리치는 2판이고 서로 겹치지 않는다', () => {
    expect(detectYaku(standardCtx(hand, '7s', { riichi: 'riichi' }))).toEqual([
      { id: 'riichi', han: 1, yakuman: 0 },
    ])
    expect(detectYaku(standardCtx(hand, '7s', { riichi: 'double' }))).toEqual([
      { id: 'doubleRiichi', han: 2, yakuman: 0 },
    ])
  })

  test('리치 없이는 일발이 성립하지 않는다', () => {
    expect(idsOf(standardCtx(hand, '7s', { ippatsu: true }))).toEqual([])
  })

  test('리치 후 일발이면 리치와 일발이 함께 성립한다', () => {
    expect(idsOf(standardCtx(hand, '7s', { riichi: 'riichi', ippatsu: true }))).toEqual(['riichi', 'ippatsu'])
  })

  test('멘젠 쯔모는 1판이다', () => {
    expect(idsOf(standardCtx(hand, '7s', { isTsumo: true }))).toEqual(['menzenTsumo'])
  })

  test('론이면 멘젠쯔모가 아니다', () => {
    expect(idsOf(standardCtx(hand, '7s', { isTsumo: false }))).toEqual([])
  })

  test('울었으면 쯔모해도 멘젠쯔모가 아니다', () => {
    const ctx = standardCtx('234m567p99s', '9s', {
      isTsumo: true,
      melds: [{ type: 'pon', tiles: '222s' }],
    })
    expect(idsOf(ctx)).not.toContain('menzenTsumo')
  })

  test('안깡만 있으면 아직 멘젠이라 쯔모가 성립한다', () => {
    const ctx = standardCtx('234m567p345s99s', '9s', {
      isTsumo: true,
      melds: [{ type: 'ankan', tiles: '2222p' }],
    })
    expect(idsOf(ctx)).toContain('menzenTsumo')
  })
})

describe('탕야오', () => {
  test('요구패가 없으면 1판이다', () => {
    expect(detectYaku(standardCtx('234m567p345s678s55p', '7s'))).toEqual([{ id: 'tanyao', han: 1, yakuman: 0 }])
  })

  test('요구패가 하나라도 있으면 불성립', () => {
    expect(idsOf(standardCtx('123m567p345s678s55p', '8s'))).not.toContain('tanyao')
  })

  test('울음 패에 요구패가 있으면 불성립', () => {
    const ctx = standardCtx('567p345s678s55p', '8s', { melds: [{ type: 'chi', tiles: '123m' }] })
    expect(idsOf(ctx)).not.toContain('tanyao')
  })

  const called = { melds: [{ type: 'chi' as const, tiles: '234m' }] }

  test('울었고 쿠이탕이 꺼져 있으면 불성립', () => {
    const rules = { ...STANDARD_RULES, kuitan: false }
    expect(idsOf(standardCtx('567p345s678s55p', '8s', { ...called, rules }))).toEqual([])
  })

  test('울었고 쿠이탕이 켜져 있으면 1판', () => {
    const rules = { ...STANDARD_RULES, kuitan: true }
    expect(detectYaku(standardCtx('567p345s678s55p', '8s', { ...called, rules }))).toEqual([
      { id: 'tanyao', han: 1, yakuman: 0 },
    ])
  })

  test('안깡만 있으면 쿠이탕이 꺼져 있어도 성립한다', () => {
    const rules = { ...STANDARD_RULES, kuitan: false }
    const ctx = standardCtx('234m567p345s55p', '5p', { rules, melds: [{ type: 'ankan', tiles: '6666s' }] })
    expect(idsOf(ctx)).toContain('tanyao')
  })

  test('치또이 모양에서도 판정한다', () => {
    expect(idsOf(chiitoiCtx('223344m556677p88s', '8s'))).toContain('tanyao')
    expect(idsOf(chiitoiCtx('223344m556677p99s', '9s'))).not.toContain('tanyao')
  })
})

describe('핑후', () => {
  test('양면 대기 론은 성립한다', () => {
    expect(detectYaku(standardCtx('234m567p345s67899s', '8s'))).toEqual([
      { id: 'pinfu', han: 1, yakuman: 0 },
    ])
  })

  test('머리가 백이면 불성립', () => {
    expect(idsOf(standardCtx('234m567p345s678s55z', '8s'))).not.toContain('pinfu')
  })

  test('간짱 대기는 불성립', () => {
    expect(idsOf(standardCtx('234m567p345s78999s', '8s'))).not.toContain('pinfu')
  })

  test('쯔모에서도 성립한다', () => {
    expect(idsOf(standardCtx('234m567p345s67899s', '8s', { isTsumo: true }))).toEqual(['menzenTsumo', 'pinfu'])
  })

  test('12 에서 3 을 기다리는 변짱은 불성립', () => {
    expect(idsOf(standardCtx('123m456p789p345s99s', '3m'))).not.toContain('pinfu')
  })

  test('89 에서 7 을 기다리는 변짱은 불성립', () => {
    expect(idsOf(standardCtx('789m456p234p345s99s', '7m'))).not.toContain('pinfu')
  })

  test('안깡이 있으면 핑후 불성립', () => {
    const ctx = standardCtx('567p345s67899s', '8s', { melds: [{ type: 'ankan', tiles: '2222m' }] })
    expect(idsOf(ctx)).not.toContain('pinfu')
  })

  test('123 을 1 로 완성하는 양면은 성립한다', () => {
    expect(idsOf(standardCtx('123p456m789m345s99s', '1p'))).toContain('pinfu')
  })

  test('789 를 9 로 완성하는 양면은 성립한다', () => {
    expect(idsOf(standardCtx('789s456m234m345p99s', '9s'))).toContain('pinfu')
  })

  test('통(p)·삭(s)의 변짱도 불성립', () => {
    expect(idsOf(standardCtx('123p456m789m345s99s', '3p'))).not.toContain('pinfu')
    expect(idsOf(standardCtx('789s456m234m345p99s', '7s'))).not.toContain('pinfu')
  })

  test('단기 대기는 불성립', () => {
    expect(idsOf(standardCtx('234m567p345s678s99p', '9p'))).not.toContain('pinfu')
  })

  test('자풍 머리는 불성립', () => {
    expect(idsOf(standardCtx('234m567p345s678s22z', '8s', { seatWind: SOUTH }))).not.toContain('pinfu')
  })

  test('장풍 머리는 불성립', () => {
    expect(idsOf(standardCtx('234m567p345s678s33z', '8s', { seatWind: SOUTH, roundWind: WEST }))).not.toContain(
      'pinfu',
    )
  })

  test('커쯔가 있으면 불성립', () => {
    expect(idsOf(standardCtx('234m567p555s678s99p', '8s'))).not.toContain('pinfu')
  })

  test('울었으면 불성립', () => {
    const ctx = standardCtx('234m567p678s99p', '8s', { melds: [{ type: 'chi', tiles: '345s' }] })
    expect(idsOf(ctx)).not.toContain('pinfu')
  })

  test('자풍도 장풍도 아닌 풍패 머리면 양면 론이 성립한다', () => {
    expect(idsOf(standardCtx('234m567p345s678s44z', '8s', { seatWind: SOUTH, roundWind: 27 }))).toContain('pinfu')
  })
})

describe('이페코', () => {
  test('멘젠에서 같은 슌쯔 둘이면 1판', () => {
    expect(idsOf(standardCtx('223344m567p678s99p', '9p'))).toEqual(['iipeikou'])
  })

  test('같은 슌쯔가 없으면 불성립', () => {
    expect(idsOf(standardCtx('234m567p345s678s99p', '8s'))).not.toContain('iipeikou')
  })

  test('울음이 있으면 불성립', () => {
    const ctx = standardCtx('223344m567p99p', '4m', { melds: [{ type: 'chi', tiles: '678s' }] })
    expect(idsOf(ctx)).not.toContain('iipeikou')
  })

  test('치또이 모양에서는 성립하지 않고 예외도 없다', () => {
    expect(idsOf(chiitoiCtx('223344m556677p88s', '8s'))).not.toContain('iipeikou')
  })
})

describe('detectYaku', () => {
  test('역이 없는 패에는 빈 배열을 돌려준다', () => {
    expect(detectYaku(standardCtx('123m567p345s678s99p', '7s'))).toEqual([])
  })

  test('국사 모양에서도 예외 없이 국사무쌍만 돌려준다', () => {
    const ctx = { ...chiitoiCtx('19m19p19s12345677z', '7z'), shape: { kind: 'kokushi' as const } }
    expect(detectYaku(ctx).map((yaku) => yaku.id)).toEqual(['kokushi'])
  })

  test('역만이 하나라도 있으면 역만만 돌려준다', () => {
    const fakeYakuman: YakuDef = { id: 'daisangen', han: 13, openHan: 13, yakuman: 1, detect: () => true }
    const ctx = standardCtx('234m567p345s678s55p', '8s', { riichi: 'riichi' })
    expect(detectYaku(ctx, [...YAKU_REGISTRY, fakeYakuman])).toEqual([{ id: 'daisangen', han: 13, yakuman: 1 }])
  })

  test('레지스트리에 같은 id 가 둘 없다', () => {
    const ids = YAKU_REGISTRY.map((def) => def.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
