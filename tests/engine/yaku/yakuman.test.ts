import { describe, expect, test } from 'vitest'
import type { WinContext } from '../../../src/engine/yaku/context'
import { detectYaku } from '../../../src/engine/yaku/registry'
import type { YakuId } from '../../../src/engine/yaku/types'
import { kokushiCtx, standardCtx } from './ctx'

const idsOf = (ctx: WinContext): YakuId[] => detectYaku(ctx).map((yaku) => yaku.id)
const yakumanSum = (ctx: WinContext): number => detectYaku(ctx).reduce((sum, yaku) => sum + yaku.yakuman, 0)

describe('국사무쌍', () => {
  test('열세 가지 요구패에 한 장 겹치면 역만 1이다', () => {
    const ctx = kokushiCtx('119m19p19s1234567z', '9m')
    expect(idsOf(ctx)).toEqual(['kokushi'])
    expect(yakumanSum(ctx)).toBe(1)
  })

  test('13면 대기도 더블이 아니라 역만 1이다', () => {
    expect(yakumanSum(kokushiCtx('119m19p19s1234567z', '1m'))).toBe(1)
  })

  test('표준 모양에는 성립하지 않는다', () => {
    expect(idsOf(standardCtx('234m567p345s678s99s', '7s'))).not.toContain('kokushi')
  })
})

describe('스안커', () => {
  const hand = '111m222p333s777s55z'

  test('쯔모로 완성하면 역만 1이다', () => {
    const ctx = standardCtx(hand, '7s', { isTsumo: true })
    expect(idsOf(ctx)).toEqual(['suuankou'])
    expect(yakumanSum(ctx)).toBe(1)
  })

  test('단기 대기는 론이어도 성립하고 더블이 아니라 역만 1이다', () => {
    const ctx = standardCtx(hand, '5z')
    expect(idsOf(ctx)).toEqual(['suuankou'])
    expect(yakumanSum(ctx)).toBe(1)
  })

  test('커쯔를 론으로 완성하면 성립하지 않는다', () => {
    expect(idsOf(standardCtx(hand, '7s'))).not.toContain('suuankou')
  })

  test('울었으면 성립하지 않는다', () => {
    const ctx = standardCtx('111m222p333s55z', '5z', { melds: [{ type: 'pon', tiles: '777s' }], isTsumo: true })
    expect(idsOf(ctx)).not.toContain('suuankou')
  })
})

describe('대삼원', () => {
  test('삼원패 커쯔 셋이면 역만이고 역패는 따로 세지 않는다', () => {
    expect(idsOf(standardCtx('555z666z777z123m55p', '5p'))).toEqual(['daisangen'])
  })

  test('대삼원과 자일색이 겹치면 역만 합 2다', () => {
    const ctx = standardCtx('555z666z777z11z', '1z', { melds: [{ type: 'pon', tiles: '333z' }], isTsumo: true })
    expect(idsOf(ctx).sort()).toEqual(['daisangen', 'tsuuiisou'])
    expect(yakumanSum(ctx)).toBe(2)
  })

  test('삼원패 커쯔가 둘뿐이면 성립하지 않는다', () => {
    expect(idsOf(standardCtx('555z666z77z123m456p', '7z'))).not.toContain('daisangen')
  })
})

describe('소사희 · 대사희', () => {
  test('풍패 커쯔 셋과 풍패 머리면 소사희 역만 1이다', () => {
    const ctx = standardCtx('111z222z333z456m44z', '4z')
    expect(idsOf(ctx)).toEqual(['shousuushii'])
    expect(yakumanSum(ctx)).toBe(1)
  })

  test('풍패 커쯔 넷이면 대사희이고 더블 역만이 아니라 역만 1이다', () => {
    const ctx = standardCtx('111z222z333z444z55m', '1z')
    expect(idsOf(ctx)).toEqual(['daisuushii'])
    expect(yakumanSum(ctx)).toBe(1)
  })

  test('풍패 커쯔가 둘이면 성립하지 않는다', () => {
    const ids = idsOf(standardCtx('111z222z456m789p44z', '4z'))
    expect(ids).not.toContain('shousuushii')
    expect(ids).not.toContain('daisuushii')
  })
})

describe('자일색 · 청노두 · 녹일색', () => {
  test('자패만이면 자일색이다', () => {
    expect(idsOf(standardCtx('111z222z555z666z77z', '6z'))).toEqual(['tsuuiisou'])
  })

  test('수패가 섞이면 자일색이 아니다', () => {
    expect(idsOf(standardCtx('111z222z555z666z77m', '7m'))).not.toContain('tsuuiisou')
  })

  test('노두패(1·9)만이면 청노두다', () => {
    expect(idsOf(standardCtx('111m999m111p999p11s', '9m'))).toEqual(['chinroutou'])
  })

  test('자패가 섞이면 청노두가 아니다', () => {
    expect(idsOf(standardCtx('111m999m111p999p11z', '9m'))).not.toContain('chinroutou')
  })

  test('2·3·4·6·8삭만이면 녹일색이고 발이 없어도 된다', () => {
    expect(idsOf(standardCtx('234s234s444s666s88s', '8s'))).toEqual(['ryuuiisou'])
  })

  test('발이 섞여도 녹일색이다', () => {
    expect(idsOf(standardCtx('234s666s888s222s66z', '6z'))).toEqual(['ryuuiisou'])
  })

  test('5삭이 섞이면 녹일색이 아니다', () => {
    expect(idsOf(standardCtx('234s234s444s666s55s', '5s'))).not.toContain('ryuuiisou')
  })
})

describe('구련보등', () => {
  test('1112345678999에 한 장이 더해지면 역만 1이다', () => {
    const ctx = standardCtx('11123455678999m', '5m')
    expect(idsOf(ctx)).toEqual(['chuuren'])
    expect(yakumanSum(ctx)).toBe(1)
  })

  test('순정 구련(9면 대기)도 더블이 아니라 역만 1이다', () => {
    expect(yakumanSum(standardCtx('11112345678999m', '1m'))).toBe(1)
  })

  test('울었으면 성립하지 않는다', () => {
    const ctx = standardCtx('11123456m', '6m', { melds: [{ type: 'pon', tiles: '999m' }] })
    expect(idsOf(ctx)).not.toContain('chuuren')
  })

  test('형태가 다르면 성립하지 않는다', () => {
    expect(idsOf(standardCtx('11122233344455m', '5m'))).not.toContain('chuuren')
  })
})

describe('스깡쯔', () => {
  const kans = [
    { type: 'ankan' as const, tiles: '1111m' },
    { type: 'ankan' as const, tiles: '2222p' },
    { type: 'minkan' as const, tiles: '3333s' },
    { type: 'kakan' as const, tiles: '4444s' },
  ]

  test('깡 넷이면 역만 1이다', () => {
    const ctx = standardCtx('55z', '5z', { melds: kans })
    expect(idsOf(ctx)).toEqual(['suukantsu'])
    expect(yakumanSum(ctx)).toBe(1)
  })

  test('깡 셋이면 성립하지 않는다', () => {
    const ctx = standardCtx('456m55z', '5z', { melds: kans.slice(0, 3) })
    expect(idsOf(ctx)).not.toContain('suukantsu')
  })
})

describe('천화 · 지화', () => {
  const hand = '234m567p345s678s99s'

  test('친이 첫 쯔모로 화료하면 천화다', () => {
    expect(idsOf(standardCtx(hand, '7s', { isTsumo: true, firstTurnTsumo: true, isDealer: true }))).toEqual(['tenhou'])
  })

  test('자가 첫 쯔모로 화료하면 지화다', () => {
    expect(idsOf(standardCtx(hand, '7s', { isTsumo: true, firstTurnTsumo: true, isDealer: false }))).toEqual(['chiihou'])
  })

  test('첫 쯔모가 아니면 성립하지 않는다', () => {
    expect(idsOf(standardCtx(hand, '7s', { isTsumo: true, isDealer: true }))).not.toContain('tenhou')
  })

  test('론이면 성립하지 않는다', () => {
    expect(idsOf(standardCtx(hand, '7s', { firstTurnTsumo: true, isDealer: false }))).not.toContain('chiihou')
  })
})
