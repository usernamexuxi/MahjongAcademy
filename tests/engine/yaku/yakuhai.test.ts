import { describe, expect, test } from 'vitest'
import type { WinContext } from '../../../src/engine/yaku/context'
import { detectYaku } from '../../../src/engine/yaku/registry'
import type { YakuId } from '../../../src/engine/yaku/types'
import { standardCtx } from './ctx'

const idsOf = (ctx: WinContext): YakuId[] => detectYaku(ctx).map((yaku) => yaku.id)
const EAST = 27
const SOUTH = 28

describe('역패', () => {
  test('중 커쯔(울음)는 1판', () => {
    const ctx = standardCtx('234m567p345s99s', '5s', { melds: [{ type: 'pon', tiles: '777z' }] })
    expect(detectYaku(ctx)).toEqual([{ id: 'chun', han: 1, yakuman: 0 }])
  })

  test('백·발도 각각 1판이다', () => {
    const haku = standardCtx('234m567p345s99s', '5s', { melds: [{ type: 'pon', tiles: '555z' }] })
    const hatsu = standardCtx('234m567p345s99s', '5s', { melds: [{ type: 'pon', tiles: '666z' }] })
    expect(idsOf(haku)).toEqual(['haku'])
    expect(idsOf(hatsu)).toEqual(['hatsu'])
  })

  test('멘젠 손 안의 커쯔도 센다', () => {
    expect(idsOf(standardCtx('777z234m567p345s99s', '9s'))).toEqual(['chun'])
  })

  test('안깡도 커쯔로 센다', () => {
    const ctx = standardCtx('234m567p345s99s', '9s', { melds: [{ type: 'ankan', tiles: '7777z' }] })
    expect(idsOf(ctx)).toContain('chun')
  })

  test('자풍과 장풍이 같은 동 커쯔는 2판이다', () => {
    const ctx = standardCtx('234m567p345s99s', '5s', {
      seatWind: EAST,
      roundWind: EAST,
      melds: [{ type: 'pon', tiles: '111z' }],
    })
    const found = detectYaku(ctx)
    expect(found.map((yaku) => yaku.id)).toEqual(['yakuhaiSeat', 'yakuhaiRound'])
    expect(found.reduce((sum, yaku) => sum + yaku.han, 0)).toBe(2)
  })

  test('자풍만 일치하면 1판이다', () => {
    const ctx = standardCtx('234m567p345s99s', '5s', {
      seatWind: SOUTH,
      roundWind: EAST,
      melds: [{ type: 'pon', tiles: '222z' }],
    })
    expect(idsOf(ctx)).toEqual(['yakuhaiSeat'])
  })

  test('장풍만 일치하면 1판이다', () => {
    const ctx = standardCtx('234m567p345s99s', '5s', {
      seatWind: SOUTH,
      roundWind: EAST,
      melds: [{ type: 'pon', tiles: '111z' }],
    })
    expect(idsOf(ctx)).toEqual(['yakuhaiRound'])
  })

  test('자풍도 장풍도 아닌 풍패 커쯔는 역이 아니다', () => {
    const ctx = standardCtx('234m567p345s99s', '5s', {
      seatWind: SOUTH,
      roundWind: EAST,
      melds: [{ type: 'pon', tiles: '444z' }],
    })
    expect(idsOf(ctx)).toEqual([])
  })

  test('역패 머리(또이츠)는 역이 아니다', () => {
    expect(idsOf(standardCtx('234m567p345s678s77z', '7s'))).toEqual([])
  })

  test('수패 커쯔는 역이 아니다', () => {
    const ctx = standardCtx('234m567p345s99s', '5s', { melds: [{ type: 'pon', tiles: '222p' }] })
    expect(idsOf(ctx)).toEqual([])
  })
})
