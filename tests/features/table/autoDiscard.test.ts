import { describe, expect, test } from 'vitest'
import type { RoundAction, RoundState } from '../../../src/engine/game/types'
import { toPlayerView } from '../../../src/engine/game/view'
import { autoDiscardFor } from '../../../src/features/table/model/autoDiscard'
import { discardKind, NOTEN_A, NOTEN_B, NOTEN_C, passAll, stepTimes, startRound, tsumogiri } from '../../engine/game/roundHelpers'

/** 1p·4p 대기 텐파이. 친의 첫 쯔모 5s 뒤 6z 를 버리며 리치한다. */
const DEALER_RIICHI_HAND = '123m456m789m23p5s6z'

/** 친이 리치하고 한 바퀴 돈 뒤 다시 쯔모한 상태. nextDraw 가 그 쯔모패다. */
function riichiDrawn(nextDraw: string): RoundState {
  const hands = { 0: DEALER_RIICHI_HAND, 1: NOTEN_A, 2: NOTEN_B, 3: NOTEN_C }
  const declared = passAll(discardKind(startRound({ hands, draws: `5s1z2z3z${nextDraw}` }), '6z', true))
  return stepTimes(declared, 3)
}

describe('autoDiscardFor — 리치 후 자동 쯔모기리', () => {
  test('리치 중이고 할 수 있는 것이 쯔모패 버리기뿐이면 그 타패를 돌려준다', () => {
    const state = riichiDrawn('9s')
    expect(state.turn).toBe(0)
    const view = toPlayerView(state, 0)
    expect(autoDiscardFor(view)).toEqual({ seat: 0, type: 'discard', tileId: state.drawn?.id, riichi: false })
  })

  test('쯔모 화료할 수 있으면 멈추고 사람의 선택을 기다린다', () => {
    const view = toPlayerView(riichiDrawn('1p'), 0)
    expect(view.legal.some((action) => action.type === 'tsumo')).toBe(true)
    expect(autoDiscardFor(view)).toBeNull()
  })

  test('리치 후 안깡이 합법이면 멈춘다', () => {
    const view = toPlayerView(riichiDrawn('9s'), 0)
    const ankan: RoundAction = { seat: 0, type: 'ankan', kind: 0 }
    expect(autoDiscardFor({ ...view, legal: [...view.legal, ankan] })).toBeNull()
  })

  test('리치하지 않았으면 자동으로 버리지 않는다', () => {
    const hands = { 0: DEALER_RIICHI_HAND, 1: NOTEN_A, 2: NOTEN_B, 3: NOTEN_C }
    const view = toPlayerView(startRound({ hands, draws: '5s' }), 0)
    const onlyOne = view.legal.filter((action) => action.type === 'discard').slice(0, 1)
    expect(autoDiscardFor({ ...view, legal: onlyOne })).toBeNull()
  })

  test('자기 차례가 아니면(선택지 없음) 아무것도 하지 않는다', () => {
    const state = passAll(tsumogiri(riichiDrawn('9s')))
    expect(state.turn).toBe(1)
    expect(autoDiscardFor(toPlayerView(state, 0))).toBeNull()
  })
})
