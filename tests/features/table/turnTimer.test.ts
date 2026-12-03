import { describe, expect, test } from 'vitest'
import type { RoundAction } from '../../../src/engine/game/types'
import { toPlayerView } from '../../../src/engine/game/view'
import { decisionKey, secondsLeft, timeoutAction } from '../../../src/features/table/model/turnTimer'
import { NOTEN_A, NOTEN_B, NOTEN_C, startRound, tsumogiri } from '../../engine/game/roundHelpers'

const HANDS = { 0: NOTEN_A, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_A }

function dealerFirstTurn() {
  return toPlayerView(startRound({ hands: HANDS, draws: '5s' }), 0)
}

describe('timeoutAction — 시간이 다 됐을 때 대신 하는 행동', () => {
  test('쯔모한 차례면 쯔모패를 리치 없이 버린다', () => {
    const view = dealerFirstTurn()
    expect(timeoutAction(view)).toEqual({ seat: 0, type: 'discard', tileId: view.drawn?.id, riichi: false })
  })

  test('울기 창이면 넘긴다', () => {
    const view = dealerFirstTurn()
    const pass: RoundAction = { seat: 0, type: 'pass' }
    const ron: RoundAction = { seat: 0, type: 'ron' }
    expect(timeoutAction({ ...view, drawn: null, legal: [ron, pass] })).toEqual(pass)
  })

  test('울고 난 뒤라 쯔모패가 없으면 손의 맨 오른쪽 패를 버린다', () => {
    const view = dealerFirstTurn()
    const discards = view.legal.filter((action) => action.type === 'discard' && !action.riichi)
    expect(timeoutAction({ ...view, drawn: null })).toEqual(discards.at(-1))
  })

  test('리치 타패·화료는 대신 고르지 않는다', () => {
    const view = dealerFirstTurn()
    const only: RoundAction[] = [{ seat: 0, type: 'tsumo' }, { seat: 0, type: 'discard', tileId: 1, riichi: true }]
    expect(timeoutAction({ ...view, legal: only })).toBeNull()
  })

  test('내 차례가 아니면 아무것도 하지 않는다', () => {
    const afterDiscard = tsumogiri(startRound({ hands: HANDS, draws: '5s' }))
    expect(timeoutAction(toPlayerView(afterDiscard, 2))).toBeNull()
  })
})

describe('decisionKey — 시계를 다시 거는 기준', () => {
  test('같은 차례면 뷰 객체가 새로 생겨도 같은 값이다', () => {
    const view = dealerFirstTurn()
    expect(decisionKey({ ...view, scores: { ...view.scores } })).toBe(decisionKey(view))
  })

  test('고를 것이 바뀌면 값이 바뀐다', () => {
    const view = dealerFirstTurn()
    expect(decisionKey({ ...view, drawn: null })).not.toBe(decisionKey(view))
  })

  test('시간 잴 차례가 아니면 null', () => {
    expect(decisionKey({ ...dealerFirstTurn(), legal: [] })).toBeNull()
  })
})

describe('secondsLeft', () => {
  test('올림으로 세고 0 아래로 내려가지 않는다', () => {
    expect(secondsLeft(1000, 1000, 10)).toBe(10)
    expect(secondsLeft(1000, 1001, 10)).toBe(10)
    expect(secondsLeft(1000, 10_000, 10)).toBe(1)
    expect(secondsLeft(1000, 11_000, 10)).toBe(0)
    expect(secondsLeft(1000, 99_000, 10)).toBe(0)
  })
})
