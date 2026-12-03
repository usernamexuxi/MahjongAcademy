import { describe, expect, test } from 'vitest'
import type { RoundAction, Seat } from '../../../src/engine/game/types'
import { toPlayerView, type PlayerView } from '../../../src/engine/game/view'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { buttonNotes } from '../../../src/features/teach/model/buttonNotes'
import { discardKind, NO_RED_RULES, startRound } from '../../engine/game/roundHelpers'
import { kindOf, looseTile, makeView } from './viewHelpers'

const CALL_HANDS: Record<Seat, string> = {
  0: '379m147p147s1234z',
  1: '3456m258p258s677z',
  2: '338m369p369s1155z',
  3: '1246m269p369s346z',
}

/** 치 셋(567m 678s 567p)을 한 손에 상가가 낸 패로 넷째 치를 고르는 장면. */
function fourthChi(called: string): PlayerView {
  const base = makeView({
    hand: '23s44p',
    melds: [
      { type: 'chi', tiles: '567m', from: 3 },
      { type: 'chi', tiles: '678s', from: 3 },
      { type: 'chi', tiles: '567p', from: 3 },
    ],
  })
  const ids = base.hand.filter((tile) => tile.kind === kindOf('2s') || tile.kind === kindOf('3s')).map((tile) => tile.id)
  const [a, b] = ids
  if (a === undefined || b === undefined) throw new Error('치에 쓸 패가 없습니다')
  const legal: RoundAction[] = [
    { seat: 0, type: 'chi', tileIds: [a, b] },
    { seat: 0, type: 'pass' },
  ]
  return { ...base, callTarget: { seat: 3, tile: looseTile(called) }, legal }
}

describe('buttonNotes — 버튼 설명', () => {
  const afterDiscard = discardKind(startRound({ hands: CALL_HANDS, draws: '9s', rules: NO_RED_RULES }), '3m')

  test('치 버튼: 상가가 버린 3만 + 내 4만·5만, 넘기기, 그리고 울면 멘젠이 깨진다', () => {
    const notes = buttonNotes(toPlayerView(afterDiscard, 1), STANDARD_RULES)
    expect(notes).toEqual([
      { type: 'option', option: { type: 'chi', from: 0, called: kindOf('3m'), own: [kindOf('4m'), kindOf('5m')] } },
      { type: 'option', option: { type: 'pass' } },
      { type: 'callBreaksMenzen' },
    ])
  })

  test('퐁 버튼: 손에 2장 있는 3만을 가져온다', () => {
    const notes = buttonNotes(toPlayerView(afterDiscard, 2), STANDARD_RULES)
    expect(notes[0]).toEqual({ type: 'option', option: { type: 'pon', called: kindOf('3m') } })
  })

  test('이 치로 1삭이 울음에 들어가 역이 남지 않으면 경고한다', () => {
    const notes = buttonNotes(fourthChi('1s'), STANDARD_RULES)
    expect(notes).toContainEqual({
      type: 'callLosesYaku',
      option: { type: 'chi', from: 3, called: kindOf('1s'), own: [kindOf('2s'), kindOf('3s')] },
    })
    // 이미 운 손이라 멘젠이 깨진다는 말은 하지 않는다.
    expect(notes).not.toContainEqual({ type: 'callBreaksMenzen' })
  })

  test('4삭으로 치면 쿠이탕이 남으므로 경고하지 않는다(쿠이탕 없음 규칙이면 경고한다)', () => {
    expect(buttonNotes(fourthChi('4s'), STANDARD_RULES).some((note) => note.type === 'callLosesYaku')).toBe(false)
    expect(buttonNotes(fourthChi('4s'), { ...STANDARD_RULES, kuitan: false }).some((note) => note.type === 'callLosesYaku')).toBe(true)
  })

  test('역패 퐁은 경고하지 않는다', () => {
    const view = makeView({ hand: '19m19p19s1234z55z' })
    const ids = view.hand.filter((tile) => tile.kind === kindOf('5z')).map((tile) => tile.id)
    const [a, b] = ids
    if (a === undefined || b === undefined) throw new Error('백이 2장 없습니다')
    const pon: PlayerView = {
      ...view,
      callTarget: { seat: 2, tile: looseTile('5z') },
      legal: [
        { seat: 0, type: 'pon', tileIds: [a, b] },
        { seat: 0, type: 'pass' },
      ],
    }
    expect(buttonNotes(pon, STANDARD_RULES).some((note) => note.type === 'callLosesYaku')).toBe(false)
  })

  test('리치할 수 있는 타패가 있으면 리치 설명, 쯔모 버튼이 있으면 쯔모 설명', () => {
    const view = makeView({
      hand: '123m456p789s23s1z',
      drawn: '1z',
      legal: [
        { seat: 0, type: 'discard', tileId: 1, riichi: true },
        { seat: 0, type: 'tsumo' },
      ],
    })
    expect(buttonNotes(view, STANDARD_RULES)).toEqual([{ type: 'option', option: { type: 'tsumo' } }, { type: 'riichi' }])
  })
})
