import { describe, expect, test } from 'vitest'
import type { RoundState, Seat } from '../../../src/engine/game/types'
import { actionsOf, expectPointsConserved, expectTotalConserved, kindOf, respond } from './callHelpers'
import { act, discardKind, NO_RED_RULES, passAll, startRound, tsumogiri } from './roundHelpers'

const NO_DELTAS = { 0: 0, 1: 0, 2: 0, 3: 0 }

function expectAbortive(before: RoundState, state: RoundState, reason: string): void {
  expect(state.phase).toBe('ended')
  expect(state.result).toEqual({ type: 'abortive', reason, deltas: NO_DELTAS })
  expectTotalConserved(before, state)
}

const F1 = '147p147s1234567z'
const F2 = '258p258s1234567z'
const F3 = '369p369s1234567z'

describe('구종구패(九種九牌)', () => {
  test('첫 쯔모에 요구패 9종 이상이면 kyuushu 를 고를 수 있고, 고르면 도중유국', () => {
    const state = startRound({ hands: { 0: '19m19p19s123z2345m', 1: F1, 2: F2, 3: F3 }, draws: '6m', rules: NO_RED_RULES })
    expect(actionsOf(state, 0, 'kyuushu')).toEqual([{ seat: 0, type: 'kyuushu' }])
    expect(actionsOf(state, 0, 'discard').length).toBeGreaterThan(0)
    const ended = act(state, { seat: 0, type: 'kyuushu' })
    expectAbortive(state, ended, 'kyuushu')
    expectPointsConserved(state, ended)
  })

  test('8종이면 고를 수 없다', () => {
    const state = startRound({ hands: { 0: '19m19p19s12z23456m', 1: F1, 2: F2, 3: F3 }, draws: '7m', rules: NO_RED_RULES })
    expect(actionsOf(state, 0, 'kyuushu')).toEqual([])
  })

  test('자기 첫 차례 전에 누군가 울었으면 고를 수 없다', () => {
    const hands: Record<Seat, string> = {
      0: '4z258m258p258s567z',
      1: '369m369p369s1567z',
      2: '347m347p47s44z567z',
      3: '169m189p1289s123z',
    }
    const discarded = discardKind(startRound({ hands, draws: '2z', rules: NO_RED_RULES }), '4z')
    const called = passAll(discardKind(respond(discarded, 2, 'pon'), '3m'))
    expect(called.turn).toBe(3)
    expect(actionsOf(called, 3, 'kyuushu')).toEqual([])
    let quiet = passAll(discarded)
    while (quiet.turn !== 3) quiet = passAll(tsumogiri(quiet))
    expect(actionsOf(quiet, 3, 'kyuushu')).toHaveLength(1)
  })
})

describe('사풍연타(四風連打)', () => {
  const hands: Record<Seat, string> = {
    0: '1z258m258p258s567z',
    1: '369m369p369s1567z',
    2: '147m147p147s1234z',
    3: '2468m2468p6s1234z',
  }

  function firstDiscards(lastDiscard: string): { before: RoundState; state: RoundState } {
    let state = startRound({ hands, draws: '9m9p9s5s', rules: NO_RED_RULES })
    for (const tile of ['1z', '1z', '1z']) state = passAll(discardKind(state, tile))
    const before = state
    return { before, state: passAll(discardKind(state, lastDiscard)) }
  }

  test('울음 없이 첫 타패 넷이 모두 같은 풍패면 도중유국', () => {
    const { before, state } = firstDiscards('1z')
    expectAbortive(before, state, 'suufon')
  })

  test('넷째가 다른 풍패면 계속한다', () => {
    const { state } = firstDiscards('2z')
    expect(state.phase).toBe('awaitDiscard')
    expect(state.turn).toBe(0)
  })
})

describe('사가리치(四家立直)', () => {
  test('네 번째 리치 선언패가 통과해 성립하면 도중유국, 리치봉은 탁자에 남는다', () => {
    const hands: Record<Seat, string> = {
      0: '123m456m789m11p23p',
      1: '123s456s789s22p34p',
      2: '567m567p567s99m78s',
      3: '678p111z222z333z5z',
    }
    let state = startRound({ hands, draws: '9p8p3s6z', rules: NO_RED_RULES })
    for (const tile of ['9p', '8p', '3s']) state = passAll(discardKind(state, tile, true))
    const before = state
    state = passAll(discardKind(state, '6z', true))
    expectAbortive(before, state, 'suucha')
    // 넷째 리치봉은 성립 순간(정산 전)에 나가 탁자에 남는다.
    expect(state.riichiSticks).toBe(4)
    expect(state.scores).toEqual({ 0: 24000, 1: 24000, 2: 24000, 3: 24000 })
  })
})

describe('사깡유국(四槓散了)', () => {
  test('두 명이 합계 4깡 → 다섯째 깡은 선택지에 없고, 4깡 뒤 타패가 통과되면 도중유국', () => {
    const hands: Record<Seat, string> = {
      0: '1111m2222m3333m4m',
      1: '5555p6666p789s12z',
      2: '58m1478p258s3456z',
      3: '69m239p369s12347z',
    }
    let state = startRound({ hands, draws: '9p1s', deadWall: '7653z', rules: NO_RED_RULES })
    for (const kind of ['1m', '2m', '3m']) state = act(state, { seat: 0, type: 'ankan', kind: kindOf(kind) })
    state = passAll(discardKind(state, '9p'))
    expect(state.turn).toBe(1)
    state = act(state, { seat: 1, type: 'ankan', kind: kindOf('5p') })
    expect(state.wall.doraIndicatorCount).toBe(5)
    expect(state.players[1].hand.filter((tile) => tile.kind === kindOf('6p'))).toHaveLength(4)
    expect(actionsOf(state, 1, 'ankan')).toEqual([])
    const before = state
    state = passAll(discardKind(state, '3z'))
    expectAbortive(before, state, 'suukan')
  })

  test('한 명이 4깡을 다 했으면 유국하지 않는다(스깡쯔 기회)', () => {
    const hands: Record<Seat, string> = {
      0: '1111m2222m3333m4m',
      1: '58m1478p258s3456z',
      2: '69m239p369s12347z',
      3: '567m156p147s5677z',
    }
    let state = startRound({ hands, draws: '4m', deadWall: '44m9p3z', rules: NO_RED_RULES })
    for (const kind of ['1m', '2m', '3m', '4m']) state = act(state, { seat: 0, type: 'ankan', kind: kindOf(kind) })
    expect(state.players[0].melds).toHaveLength(4)
    expect(state.players[0].hand).toHaveLength(2)
    state = passAll(discardKind(state, '9p'))
    expect(state.phase).toBe('awaitDiscard')
    expect(state.turn).toBe(1)
  })
})
