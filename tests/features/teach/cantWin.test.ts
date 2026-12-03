import { describe, expect, test } from 'vitest'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { cantRonNotes, cantTsumoNotes } from '../../../src/features/teach/model/cantWin'
import { scoreFromView } from '../../../src/features/teach/model/handState'
import { kindOf, looseTile, makeView } from './viewHelpers'

/** 사용자가 실제로 겪은 손: 치 넷(567m 678s 123s 567p) + 4p 단기에 4p 쯔모. */
const FOUR_CHI = makeView({
  hand: '4p',
  drawn: '4p',
  melds: [
    { type: 'chi', tiles: '567m', from: 3 },
    { type: 'chi', tiles: '678s', from: 3 },
    { type: 'chi', tiles: '123s', from: 3 },
    { type: 'chi', tiles: '567p', from: 3 },
  ],
})

/** 앞서 겪은 손: 멘젠 789m 4p0p5p6p7p8p9p + 치 234s, 5p 대기. */
const CHI_234S = { hand: '789m4p0p5p6p7p8p9p', melds: [{ type: 'chi' as const, tiles: '234s', from: 3 as const }] }

/** 탕야오 텐파이 234m 567p 234s 66s 45m: 3m·6m 대기. */
const TANYAO_WAIT = '234m567p234s66s45m'

describe('역 없음: 쯔모', () => {
  test('치 넷 + 44p 손은 엔진으로 보아도 역이 없다', () => {
    const drawn = FOUR_CHI.drawn
    if (drawn === null) throw new Error('쯔모 패가 없습니다')
    expect(scoreFromView(FOUR_CHI, STANDARD_RULES, { closed: FOUR_CHI.hand, winTile: drawn, isTsumo: true })).toBeNull()
  })

  test('치 넷 + 44p 손을 쯔모하면 역이 없다고, 울어서·1삭 때문·역패 없음을 이유로 든다', () => {
    expect(cantTsumoNotes(FOUR_CHI, STANDARD_RULES)).toEqual([
      {
        type: 'noYaku',
        tile: kindOf('4p'),
        by: 'tsumo',
        open: true,
        reasons: [{ type: 'openHand' }, { type: 'yaochuBlocksTanyao', kinds: [kindOf('1s')] }, { type: 'noYakuhai' }],
      },
    ])
  })

  test('쯔모 버튼이 있으면(역이 있으면) 아무 말도 하지 않는다', () => {
    expect(cantTsumoNotes({ ...FOUR_CHI, legal: [{ seat: 0, type: 'tsumo' }] }, STANDARD_RULES)).toEqual([])
  })
})

describe('역 없음: 론', () => {
  test('멘젠 789m 4p0p5p6p7p8p9p + 치 234s 는 5p 로 완성되지만 엔진으로 보아도 역이 없다', () => {
    const view = makeView(CHI_234S)
    const tile = looseTile('5p')
    expect(scoreFromView(view, STANDARD_RULES, { closed: [...view.hand, tile], winTile: tile, isTsumo: false })).toBeNull()
    expect(cantRonNotes(view, STANDARD_RULES, tile)).toEqual([
      {
        type: 'noYaku',
        tile: kindOf('5p'),
        by: 'ron',
        open: true,
        reasons: [{ type: 'openHand' }, { type: 'yaochuBlocksTanyao', kinds: [kindOf('9m'), kindOf('9p')] }, { type: 'noYakuhai' }],
      },
    ])
  })

  test('완성되지 않는 패에는 아무 말도 하지 않는다', () => {
    expect(cantRonNotes(makeView(CHI_234S), STANDARD_RULES, looseTile('1m'))).toEqual([])
  })

  test('상가 타패 뒤 이미 쯔모했어도 쯔모 패를 빼고 본다', () => {
    const view = makeView({ ...CHI_234S, drawn: '1z' })
    expect(cantRonNotes(view, STANDARD_RULES, looseTile('5p'))[0]).toMatchObject({ type: 'noYaku', by: 'ron' })
  })

  test('멘젠 노역 손(간짱 대기)을 론하려 하면 리치·멘젠쯔모·핑후·탕야오·역패가 왜 안 되는지 든다', () => {
    const notes = cantRonNotes(makeView({ hand: '123m789m789p46s99s' }), STANDARD_RULES, looseTile('5s'))
    const first = notes[0]
    if (first?.type !== 'noYaku') throw new Error('역 없음 설명이 아닙니다')
    expect(first.open).toBe(false)
    expect(first.reasons.map((reason) => reason.type)).toEqual(['noRiichi', 'ronNotTsumo', 'notPinfu', 'yaochuBlocksTanyao', 'noYakuhai'])
  })

  test('론 버튼이 그 패에 떠 있으면 아무 말도 하지 않는다', () => {
    const tile = looseTile('3m')
    const view = makeView({ hand: TANYAO_WAIT, callTarget: { seat: 2, tile }, legal: [{ seat: 0, type: 'ron' }] })
    expect(cantRonNotes(view, STANDARD_RULES, tile)).toEqual([])
  })
})

describe('후리텐', () => {
  test('역이 있는 대기패인데 론 버튼이 없고 내가 대기패를 버렸으면, 버린 패 때문이라고 한다', () => {
    const view = makeView({ hand: TANYAO_WAIT, ponds: { 0: '6m' } })
    expect(cantRonNotes(view, STANDARD_RULES, looseTile('3m'))).toEqual([
      { type: 'furiten', tile: kindOf('3m'), cause: { type: 'discarded', kinds: [kindOf('6m')] } },
    ])
  })

  test('버린 대기패가 없으면 같은 순번에 넘긴 것, 리치 중이면 리치 후 넘긴 것이라고 한다', () => {
    expect(cantRonNotes(makeView({ hand: TANYAO_WAIT }), STANDARD_RULES, looseTile('3m'))[0]).toMatchObject({
      cause: { type: 'passed' },
    })
    expect(cantRonNotes(makeView({ hand: TANYAO_WAIT, riichi: 'riichi' }), STANDARD_RULES, looseTile('3m'))[0]).toMatchObject({
      cause: { type: 'riichi' },
    })
  })
})
