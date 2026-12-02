import { describe, expect, test } from 'vitest'
import type { Seat } from '../../../src/engine/game/types'
import { nextDeciders } from '../../../src/features/table/model/nextDeciders'
import { act, discardKind, NO_RED_RULES, playToEnd, startRound } from '../../engine/game/roundHelpers'

/** 0번이 3m 을 버리면 1번은 45m 으로 치, 2번은 33m 으로 퐁할 수 있다. 3번은 울 수 없다. */
const CALL_HANDS: Record<Seat, string> = {
  0: '379m147p147s1234z',
  1: '3456m258p258s677z',
  2: '338m369p369s1155z',
  3: '1246m269p369s346z',
}

function afterDealerDiscards3m() {
  return discardKind(startRound({ hands: CALL_HANDS, draws: '9s', rules: NO_RED_RULES }), '3m')
}

describe('nextDeciders — 다음에 결정해야 하는 자리', () => {
  test('타패를 기다리면 차례인 자리 하나다', () => {
    const state = startRound({ hands: CALL_HANDS, draws: '9s', dealer: 2, rules: NO_RED_RULES })
    expect(state.phase).toBe('awaitDiscard')
    expect(nextDeciders(state)).toEqual([2])
  })

  test('선언을 기다리면 선언할 수 있는 자리 전부다', () => {
    const state = afterDealerDiscards3m()
    expect(state.phase).toBe('awaitCall')
    expect(nextDeciders(state)).toEqual([1, 2])
  })

  test('이미 응답한 자리는 빠진다', () => {
    const state = act(afterDealerDiscards3m(), { seat: 1, type: 'pass' })
    expect(state.phase).toBe('awaitCall')
    expect(nextDeciders(state)).toEqual([2])
  })

  test('국이 끝나면 아무도 결정하지 않는다', () => {
    const ended = playToEnd(startRound({ hands: CALL_HANDS, draws: '9s', rules: NO_RED_RULES }))
    expect(nextDeciders(ended)).toEqual([])
  })
})
