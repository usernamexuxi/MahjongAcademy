import { describe, expect, test } from 'vitest'
import { legalActions } from '../../../src/engine/game/round'
import type { RoundState, Seat } from '../../../src/engine/game/types'
import {
  act,
  fullDraws,
  ITTSU_WAIT_14P,
  NO_RED_RULES,
  NOTEN_A,
  NOTEN_B,
  NOTEN_C,
  NOTEN_D,
  playToEnd,
  startRound,
  step,
  tsumogiri,
  type PresetSpec,
} from './roundHelpers'

const TENPAI_SOUZU = '234s567s888s2255z'
const TENPAI_PINZU = '456p678p11s99s345m'
const TENPAI_HONOR = '666m99m777z666z13s'
/** 몸통 넷 + 7z 단기인데 7z 넉 장을 이미 다 쥐어 나올 대기패가 없다. */
const KEISHIKI_7Z = '7777z234p567p789s'

function exhaust(hands: Record<Seat, string>, extra: Partial<PresetSpec> = {}): RoundState {
  const state = playToEnd(startRound({ hands, ...extra }))
  expect(state.wall.live).toHaveLength(0)
  return state
}

function exhaustiveResult(state: RoundState) {
  if (state.result?.type !== 'exhaustive') throw new Error(`황패유국이 아닙니다: ${state.result?.type}`)
  return state.result
}

describe('황패유국 노텐벌', () => {
  test('텐파이 1명: +3000 / −1000×3, 공탁은 그대로 남는다', () => {
    const state = exhaust({ 0: ITTSU_WAIT_14P, 1: NOTEN_A, 2: NOTEN_B, 3: NOTEN_C }, { riichiSticks: 2 })
    const result = exhaustiveResult(state)
    expect(result.tenpai).toEqual([0])
    expect(result.nagashi).toEqual([])
    expect(result.deltas).toEqual({ 0: 3000, 1: -1000, 2: -1000, 3: -1000 })
    expect(state.riichiSticks).toBe(2)
    expect(state.scores).toEqual({ 0: 28000, 1: 24000, 2: 24000, 3: 24000 })
  })

  test('텐파이 2명: +1500×2 / −1500×2', () => {
    const result = exhaustiveResult(exhaust({ 0: ITTSU_WAIT_14P, 1: TENPAI_SOUZU, 2: NOTEN_A, 3: NOTEN_C }))
    expect(result.tenpai).toEqual([0, 1])
    expect(result.deltas).toEqual({ 0: 1500, 1: 1500, 2: -1500, 3: -1500 })
  })

  test('텐파이 0명: 주고받는 점수 없음', () => {
    const result = exhaustiveResult(exhaust({ 0: NOTEN_A, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }))
    expect(result.tenpai).toEqual([])
    expect(result.deltas).toEqual({ 0: 0, 1: 0, 2: 0, 3: 0 })
  })

  test('텐파이 4명: 주고받는 점수 없음', () => {
    const result = exhaustiveResult(
      exhaust({ 0: ITTSU_WAIT_14P, 1: TENPAI_SOUZU, 2: TENPAI_PINZU, 3: TENPAI_HONOR }),
    )
    expect(result.tenpai).toEqual([0, 1, 2, 3])
    expect(result.deltas).toEqual({ 0: 0, 1: 0, 2: 0, 3: 0 })
  })

  test('대기패 넉 장을 모두 쥔 형식 텐파이는 노텐이다', () => {
    const result = exhaustiveResult(exhaust({ 0: ITTSU_WAIT_14P, 1: KEISHIKI_7Z, 2: NOTEN_A, 3: NOTEN_C }))
    expect(result.tenpai).toEqual([0])
  })
})

describe('유국만관', () => {
  const TANYAO_HANDS: Record<Seat, string> = {
    0: '234m234m567m567m8m',
    1: '234p234p567p567p8p',
    2: '234s234s567s567s8s',
    3: '345m345p345s66m66p',
  }
  const YAOCHU_CYCLE = ['1m', '9m', '1p', '9p', '1s', '9s', '1z', '2z', '3z', '4z', '5z', '6z', '7z']
  /** 2번 자리(자식)의 쯔모 순번은 2, 6, …, 66 — 전부 요구패를 쥐여 쯔모기리하게 한다. */
  function seat2DrawsYaochu(): Record<number, string> {
    const fixed: Record<number, string> = {}
    for (let turn = 0; turn < 17; turn++) fixed[2 + turn * 4] = YAOCHU_CYCLE[turn % YAOCHU_CYCLE.length] ?? '1m'
    return fixed
  }

  test('버림패가 전부 요구패이고 울림당하지 않으면 만관 쯔모만큼, 노텐벌 대신, 본장 없이', () => {
    const draws = fullDraws(TANYAO_HANDS, seat2DrawsYaochu())
    const state = exhaust(TANYAO_HANDS, { draws, rules: NO_RED_RULES, honba: 2 })
    const result = exhaustiveResult(state)
    expect(result.nagashi).toEqual([2])
    expect(result.deltas).toEqual({ 0: -4000, 1: -2000, 2: 8000, 3: -2000 })
  })
})

describe('해저·하저', () => {
  test('마지막 패를 쯔모하면 해저모월', () => {
    const hands: Record<Seat, string> = { 0: NOTEN_A, 1: ITTSU_WAIT_14P, 2: NOTEN_B, 3: NOTEN_C }
    let state = startRound({ hands, draws: fullDraws(hands, { 69: '4p' }, '14p'), rules: NO_RED_RULES })
    while (state.wall.live.length > 0) state = step(state)
    expect(state.turn).toBe(1)
    state = act(state, { seat: 1, type: 'tsumo' })
    if (state.result?.type !== 'win') throw new Error('화료가 아닙니다')
    expect(state.result.wins[0]?.score.yaku.map((yaku) => yaku.id)).toContain('haitei')
  })

  test('마지막 쯔모 뒤의 타패로 론하면 하저로어', () => {
    const hands: Record<Seat, string> = { 0: NOTEN_A, 1: NOTEN_B, 2: ITTSU_WAIT_14P, 3: NOTEN_C }
    let state = startRound({ hands, draws: fullDraws(hands, { 69: '4p' }, '14p'), rules: NO_RED_RULES })
    while (state.wall.live.length > 0) state = step(state)
    state = tsumogiri(state)
    expect(legalActions(state, 2)).toContainEqual({ seat: 2, type: 'ron' })
    state = act(state, { seat: 2, type: 'ron' })
    if (state.result?.type !== 'win') throw new Error('화료가 아닙니다')
    expect(state.result.wins[0]?.score.yaku.map((yaku) => yaku.id)).toContain('houtei')
  })
})
