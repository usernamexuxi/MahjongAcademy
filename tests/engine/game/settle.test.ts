import { describe, expect, test } from 'vitest'
import { liableSeat } from '../../../src/engine/game/liability'
import { settle } from '../../../src/engine/game/settle'
import type { Meld, MeldType, RoundState, Seat } from '../../../src/engine/game/types'
import type { ScoreResult } from '../../../src/engine/scoring/evaluate'
import { parseTiles } from '../../../src/engine/tiles/notation'
import { expectPointsConserved, respond } from './callHelpers'
import {
  act,
  discardKind,
  fullDraws,
  NO_RED_RULES,
  NOTEN_A,
  NOTEN_B,
  NOTEN_C,
  NOTEN_D,
  passAll,
  startRound,
  stepTimes,
  sumOf,
} from './roundHelpers'

function meld(type: MeldType, tiles: string, calledFrom: Seat | null, kanOrder?: number): Meld {
  const base: Meld = { type, tiles: parseTiles(tiles), calledFrom }
  return kanOrder === undefined ? base : { ...base, kanOrder }
}

describe('liableSeat — 책임지불(包)', () => {
  const dragons = [meld('pon', '555z', 1), meld('pon', '666z', 2), meld('pon', '777z', 3)]

  test('대삼원: 셋째 삼원패 울음을 준 사람', () => {
    expect(liableSeat(dragons, ['daisangen'])).toBe(3)
  })

  test('셋째 삼원패가 안깡이거나 손 안에 있으면 책임 없음', () => {
    expect(liableSeat([...dragons.slice(0, 2), meld('ankan', '7777z', null, 1)], ['daisangen'])).toBeNull()
    expect(liableSeat(dragons.slice(0, 2), ['daisangen'])).toBeNull()
  })

  test('대삼원이 아니면 책임 없음', () => {
    expect(liableSeat(dragons, ['toitoi'])).toBeNull()
  })

  test('가깡으로 바뀌어도 책임은 그 퐁을 준 사람', () => {
    const upgraded = [meld('kakan', '5555z', 1, 1), meld('pon', '666z', 2), meld('pon', '777z', 3)]
    expect(liableSeat(upgraded, ['daisangen'])).toBe(3)
  })

  test('대사희: 넷째 풍패 울음을 준 사람', () => {
    const winds = [meld('pon', '111z', 2), meld('pon', '222z', 3), meld('minkan', '3333z', 3, 1), meld('pon', '444z', 0)]
    expect(liableSeat(winds, ['daisuushii'])).toBe(0)
  })

  test('스깡쯔: 넷째 깡이 대명깡이면 그 패를 준 사람, 안깡·가깡이면 없음', () => {
    const three = [meld('ankan', '1111m', null, 1), meld('kakan', '2222m', 2, 3), meld('minkan', '3333m', 3, 2)]
    expect(liableSeat([...three, meld('minkan', '4444m', 0, 4)], ['suukantsu'])).toBe(0)
    expect(liableSeat([...three, meld('ankan', '4444m', null, 4)], ['suukantsu'])).toBeNull()
    // 퐁(2222m)을 먼저 했고, 넷째 깡은 나중에 한 그 퐁의 가깡이다.
    const kakanLast = [
      meld('kakan', '2222m', 2, 4),
      meld('ankan', '1111m', null, 1),
      meld('minkan', '3333m', 3, 2),
      meld('minkan', '4444m', 0, 3),
    ]
    expect(liableSeat(kakanLast, ['suukantsu'])).toBeNull()
  })
})

function scoreOf(base: number): ScoreResult {
  return { yaku: [], dora: 0, uraDora: 0, redDora: 0, han: 0, fu: 0, fuItems: [], limit: null, yakumanCount: 0, base }
}

function tableState(honba: number, riichiSticks: number): RoundState {
  return startRound({ hands: { 0: NOTEN_A, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, honba, riichiSticks })
}

describe('settle — 여러 화료와 책임지불', () => {
  test('더블론: 본장·공탁은 방총자(2번)에서 순서상 가까운 3번만 받는다', () => {
    const state = tableState(2, 3)
    const deltas = settle(state, [
      { seat: 1, from: 2, score: scoreOf(2000), liable: null },
      { seat: 3, from: 2, score: scoreOf(2000), liable: null },
    ])
    expect(deltas).toEqual({ 0: 0, 1: 8000, 2: -16600, 3: 11600 })
    expect(sumOf(deltas)).toBe(3000)
  })

  test('책임지불 론: 방총자와 책임자가 반씩, 본장은 방총자', () => {
    const deltas = settle(tableState(1, 0), [{ seat: 1, from: 2, score: scoreOf(8000), liable: 3 }])
    expect(deltas).toEqual({ 0: 0, 1: 32300, 2: -16300, 3: -16000 })
  })

  test('책임지불 쯔모: 책임자가 전액(본장 포함)', () => {
    const deltas = settle(tableState(1, 1), [{ seat: 1, from: null, score: scoreOf(8000), liable: 3 }])
    expect(deltas).toEqual({ 0: 0, 1: 33300, 2: 0, 3: -32300 })
  })
})

describe('책임지불 — 한 국 진행', () => {
  test('대삼원 셋째 퐁을 준 2번이 쯔모 역만을 혼자 낸다', () => {
    const hands: Record<Seat, string> = {
      0: '8m147p1479s12345z',
      1: '12399m14p556677z',
      2: '257m235689s1267z',
      3: '367m369p147s1234z',
    }
    let state = startRound({ hands, draws: fullDraws(hands, { 6: '4m' }, '14m'), rules: NO_RED_RULES })
    state = respond(discardKind(state, '5z'), 1, 'pon')
    state = passAll(discardKind(state, '1p'))
    state = respond(discardKind(state, '6z'), 1, 'pon')
    state = passAll(discardKind(state, '4p'))
    state = respond(discardKind(state, '7z'), 1, 'pon')
    state = passAll(discardKind(state, '1m'))
    state = stepTimes(state, 3)
    expect(state.turn).toBe(1)
    const before = state
    state = act(state, { seat: 1, type: 'tsumo' })
    if (state.result?.type !== 'win') throw new Error('화료가 아닙니다')
    expect(state.result.wins[0]?.liable).toBe(2)
    expect(state.result.deltas).toEqual({ 0: 0, 1: 32000, 2: -32000, 3: 0 })
    expectPointsConserved(before, state)
  })
})
