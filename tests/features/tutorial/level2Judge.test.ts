import { describe, expect, test } from 'vitest'
import { callVerdict } from '../../../src/features/tutorial/model/callJudge'
import { canRon, discardedWaits } from '../../../src/features/tutorial/model/furitenJudge'
import { basicYakuOf, evaluateCase, sameYakuSet } from '../../../src/features/tutorial/model/winJudge'
import { parseKinds } from '../../../src/engine/tiles/notation'

const HAND = '34m678p234s55z999s'

describe('울기 판정', () => {
  test('치는 상가에게서만, 슌쯔가 되는 2장이 있어야 한다', () => {
    expect(callVerdict({ hand: HAND, tile: '2m', from: 'left', call: 'chi' })).toBe('ok')
    expect(callVerdict({ hand: HAND, tile: '5m', from: 'right', call: 'chi' })).toBe('chiOnlyFromLeft')
    expect(callVerdict({ hand: HAND, tile: '9m', from: 'left', call: 'chi' })).toBe('noRun')
    expect(callVerdict({ hand: HAND, tile: '5z', from: 'left', call: 'chi' })).toBe('noRun')
  })

  test('퐁은 같은 패 2장, 깡은 3장이 있으면 누구에게서나', () => {
    expect(callVerdict({ hand: HAND, tile: '5z', from: 'across', call: 'pon' })).toBe('ok')
    expect(callVerdict({ hand: HAND, tile: '3m', from: 'left', call: 'pon' })).toBe('needPair')
    expect(callVerdict({ hand: HAND, tile: '9s', from: 'right', call: 'kan' })).toBe('ok')
    expect(callVerdict({ hand: HAND, tile: '5z', from: 'right', call: 'kan' })).toBe('needTriplet')
  })
})

describe('화료 장면의 역(엔진)', () => {
  const closed = { hand: '123m456p79s234s55p', winTile: '8s' }

  test('멘젠 론·리치 없음·간짱 대기면 역이 없다', () => {
    expect(evaluateCase({ ...closed, tsumo: false, riichi: false })).toBeNull()
    expect(basicYakuOf({ ...closed, tsumo: false, riichi: false })).toEqual([])
  })

  test('리치하거나 쯔모하면 역이 생긴다', () => {
    expect(basicYakuOf({ ...closed, tsumo: false, riichi: true })).toEqual(['riichi'])
    expect(basicYakuOf({ ...closed, tsumo: true, riichi: false })).toEqual(['menzenTsumo'])
  })

  test('울면 멘젠 역이 사라진다: 퐁한 손의 쯔모에는 멘젠쯔모가 없다', () => {
    const open = { hand: '123m456p789s5s', melds: [{ type: 'pon' as const, tiles: '666z' }], winTile: '5s' }
    expect(basicYakuOf({ ...open, tsumo: true, riichi: false })).toEqual(['yakuhai'])
  })

  test('고른 역 비교는 순서와 상관없다', () => {
    expect(sameYakuSet(['pinfu', 'riichi'], ['riichi', 'pinfu'])).toBe(true)
    expect(sameYakuSet(['riichi'], ['riichi', 'pinfu'])).toBe(false)
  })
})

describe('후리텐 판정', () => {
  const hand = '234567m345p45s88p'

  test('대기패 하나라도 버렸으면 론할 수 없다', () => {
    expect(discardedWaits({ hand, discards: '1m6s' })).toEqual(parseKinds('6s'))
    expect(canRon({ hand, discards: '1m6s' })).toBe(false)
    expect(canRon({ hand, discards: '1m2s' })).toBe(true)
  })
})
