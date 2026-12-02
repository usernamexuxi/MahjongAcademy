import { describe, expect, test } from 'vitest'
import { isFuriten } from '../../../src/engine/game/furiten'
import { legalActions } from '../../../src/engine/game/round'
import type { RoundState } from '../../../src/engine/game/types'
import {
  act,
  discardKind,
  ITTSU_WAIT_14P,
  NOTEN_A,
  NOTEN_B,
  NOTEN_C,
  NOTEN_D,
  passAll,
  startRound,
  step,
  stepTimes,
  tsumogiri,
} from './roundHelpers'

/** 1번 자리가 1p·4p 대기(일기통관)로 텐파이. 나머지는 노텐. */
function seat1WaitsOn14p(draws: string): RoundState {
  return startRound({ hands: { 0: NOTEN_B, 1: ITTSU_WAIT_14P, 2: NOTEN_C, 3: NOTEN_D }, draws })
}

const canRon = (state: RoundState) => legalActions(state, 1).some((action) => action.type === 'ron')
const canTsumo = (state: RoundState) => legalActions(state, 1).some((action) => action.type === 'tsumo')

describe('Review Focus 1: 후리텐', () => {
  test('(a) 자기 버림패에 대기패가 있으면 론은 안 되고 쯔모는 된다', () => {
    let state = step(seat1WaitsOn14p('1z4p1p2z3z1p'))
    expect(canTsumo(state)).toBe(true)
    state = step(state)
    expect(state.players[1].furiten.permanent).toBe(true)
    state = tsumogiri(state)
    expect(canRon(state)).toBe(false)
    state = passAll(state)
    expect(state.phase).toBe('awaitDiscard')
    expect(state.turn).toBe(3)
    expect(isFuriten(state, 1)).toBe(true)
    state = stepTimes(state, 2)
    expect(state.turn).toBe(1)
    expect(canTsumo(state)).toBe(true)
  })

  test('(b) 론할 수 있는 패를 넘기면 자기 다음 타패 전까지 론 불가', () => {
    let state = stepTimes(seat1WaitsOn14p('1z2z3z4p1p4z1p'), 3)
    state = tsumogiri(state)
    expect(state.phase).toBe('awaitCall')
    expect(canRon(state)).toBe(true)
    state = act(state, { seat: 1, type: 'pass' })
    expect(state.players[1].furiten.temporary).toBe(true)
    state = tsumogiri(state)
    expect(canRon(state)).toBe(false)
    state = passAll(state)
    expect(isFuriten(state, 1)).toBe(true)
    state = passAll(tsumogiri(state))
    expect(state.players[1].furiten.temporary).toBe(false)
    expect(isFuriten(state, 1)).toBe(false)
    state = tsumogiri(state)
    expect(state.phase).toBe('awaitCall')
    expect(canRon(state)).toBe(true)
  })

  test('(c) 리치 후 론할 수 있는 패를 넘기면 그 국이 끝날 때까지 론 불가', () => {
    let state = step(seat1WaitsOn14p('1z2z4p3z4z5z1p'))
    state = passAll(discardKind(state, '2z', true))
    expect(state.players[1].riichi).toBe('double')
    state = tsumogiri(state)
    expect(canRon(state)).toBe(true)
    state = act(state, { seat: 1, type: 'pass' })
    expect(state.players[1].furiten.riichi).toBe(true)
    state = stepTimes(state, 2)
    expect(legalActions(state, 1).filter((action) => action.type === 'discard')).toHaveLength(1)
    state = step(state)
    expect(state.players[1].furiten.temporary).toBe(false)
    state = tsumogiri(state)
    expect(state.phase).toBe('awaitDiscard')
    expect(canRon(state)).toBe(false)
    expect(isFuriten(state, 1)).toBe(true)
  })

  test('역이 없어 론할 수 없는 대기패를 넘겨도 동순 후리텐이 된다', () => {
    // 1번은 13s 로 2s 를 치할 수 있어 응답 대기가 생기므로, 모두 넘긴 뒤에 본다.
    const state = passAll(
      discardKind(startRound({ hands: { 0: NOTEN_B, 1: '123m456p789s55m13s', 2: NOTEN_C, 3: NOTEN_A }, draws: '2s' }), '2s'),
    )
    expect(state.players[1].furiten.temporary).toBe(true)
  })
})
