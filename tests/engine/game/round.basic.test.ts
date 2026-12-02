import { describe, expect, test } from 'vitest'
import { IllegalActionError, applyAction, createRound, legalActions } from '../../../src/engine/game/round'
import type { RoundAction, RoundState } from '../../../src/engine/game/types'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { parseKinds } from '../../../src/engine/tiles/notation'
import {
  act,
  assertConserved,
  configOf,
  discardKind,
  EAST,
  NOTEN_A,
  NOTEN_B,
  NOTEN_C,
  passAll,
  stepTimes,
  startRound,
  sumOf,
  tsumogiri,
  type PresetSpec,
} from './roundHelpers'

const kind = (notation: string) => parseKinds(notation)[0]

/** 친: 6z 를 버리면 23p 양면 텐파이(일기통관). 첫 쯔모는 5s. */
const DEALER_RIICHI_HAND = '123m456m789m23p5s6z'

function riichiSpec(draws: string, extra: Partial<PresetSpec> = {}): PresetSpec {
  return { hands: { 0: DEALER_RIICHI_HAND, 1: NOTEN_A, 2: NOTEN_B, 3: NOTEN_C }, draws, ...extra }
}

function riichiDiscards(state: RoundState, seat: 0 | 1 | 2 | 3): RoundAction[] {
  return legalActions(state, seat).filter((action) => action.type === 'discard' && action.riichi)
}

function tileKindOf(state: RoundState, action: RoundAction): number | undefined {
  if (action.type !== 'discard') return undefined
  return state.players[action.seat].hand.find((tile) => tile.id === action.tileId)?.kind
}

describe('배패와 타패', () => {
  test('프리셋 없이 시작하면 친 14장, 자식 13장, 패산 69장', () => {
    const { rules, seed, roundWind, dealer, honba, riichiSticks, scores } = configOf(riichiSpec(''))
    const state = createRound({ rules, seed, roundWind, dealer, honba, riichiSticks, scores })
    assertConserved(state)
    expect(state.players[0].hand).toHaveLength(14)
    expect(state.players[1].hand).toHaveLength(13)
    expect(state.wall.live).toHaveLength(69)
    expect(state.phase).toBe('awaitDiscard')
    expect(state.turn).toBe(0)
    expect(state.drawn).not.toBeNull()
  })

  test('친이 타패하면 다음 자리 차례이고 그 자리 손이 14장이다', () => {
    const state = tsumogiri(startRound(riichiSpec('5s')))
    expect(state.turn).toBe(1)
    expect(state.players[1].hand).toHaveLength(14)
    expect(state.players[0].hand).toHaveLength(13)
    expect(state.players[0].pond).toHaveLength(1)
  })

  test('차례가 아닌 자리의 행동·텐파이가 아닌 리치는 IllegalActionError', () => {
    const state = startRound(riichiSpec('5s'))
    const seat1Tile = state.players[1].hand[0]
    expect(seat1Tile).toBeDefined()
    expect(() => applyAction(state, { seat: 1, type: 'discard', tileId: seat1Tile?.id ?? -1, riichi: false })).toThrow(
      IllegalActionError,
    )
    const twoPin = state.players[0].hand.find((tile) => tile.kind === kind('2p'))
    expect(() => applyAction(state, { seat: 0, type: 'discard', tileId: twoPin?.id ?? -1, riichi: true })).toThrow(
      IllegalActionError,
    )
  })

  test('같은 시드와 행동 기록으로 같은 상태가 재현된다', () => {
    const spec = riichiSpec('5s1z2z3z')
    const played = stepTimes(startRound(spec), 3)
    let replayed = createRound(configOf(spec))
    for (const action of played.log) replayed = applyAction(replayed, action)
    expect(replayed).toEqual(played)
  })
})

describe('프리셋 검증', () => {
  test('빨간 5를 끈 규칙에서 0 표기는 오류', () => {
    const spec = riichiSpec('0s', { rules: { ...STANDARD_RULES, redFives: 0 } })
    expect(() => createRound(configOf(spec))).toThrow(/빨간/)
  })

  test('손이 13장이 아니면 오류', () => {
    expect(() => createRound(configOf({ hands: { 0: '123m', 1: NOTEN_A, 2: NOTEN_B, 3: NOTEN_C } }))).toThrow(/13/)
  })

  test('같은 패가 4장을 넘으면 오류', () => {
    expect(() => createRound(configOf(riichiSpec('1z1z')))).toThrow()
  })
})

describe('리치', () => {
  test('텐파이를 유지하는 버림패에만 리치가 붙는다', () => {
    const state = startRound(riichiSpec('5s'))
    const riichi = riichiDiscards(state, 0)
    expect(riichi.length).toBeGreaterThan(0)
    expect(riichi.every((action) => tileKindOf(state, action) === kind('6z'))).toBe(true)
  })

  test('점수가 1,000점 미만이면 리치할 수 없다', () => {
    const state = startRound(riichiSpec('5s', { scores: { 0: 900, 1: 25000, 2: 25000, 3: 25000 } }))
    expect(riichiDiscards(state, 0)).toEqual([])
  })

  test('패산이 4장 미만이면 리치할 수 없다', () => {
    const state = startRound(riichiSpec('5s'))
    const nearEnd: RoundState = { ...state, wall: { ...state.wall, live: state.wall.live.slice(0, 3) } }
    expect(riichiDiscards(nearEnd, 0)).toEqual([])
  })

  test('첫 타패 리치는 더블 리치, 통과되면 −1000점·공탁 +1', () => {
    const state = discardKind(startRound(riichiSpec('5s')), '6z', true)
    expect(state.players[0].riichi).toBe('double')
    expect(state.players[0].ippatsu).toBe(true)
    expect(state.players[0].pond[0]?.riichi).toBe(true)
    expect(state.scores[0]).toBe(24000)
    expect(state.riichiSticks).toBe(1)
  })

  test('두 번째 타패 리치는 일반 리치이고, 리치 후에는 쯔모한 패만 버린다', () => {
    let state = discardKind(startRound(riichiSpec('5s1z2z3z7z8s8p8m9s')), '6z')
    state = stepTimes(state, 3)
    state = passAll(discardKind(state, '7z', true))
    expect(state.players[0].riichi).toBe('riichi')
    state = stepTimes(state, 3)
    const discards = legalActions(state, 0).filter((action) => action.type === 'discard')
    expect(discards).toEqual([{ seat: 0, type: 'discard', tileId: state.drawn?.id, riichi: false }])
  })

  test('리치 선언패로 론당하면 리치는 성립하지 않고 공탁도 내지 않는다', () => {
    const spec: PresetSpec = {
      hands: { 0: DEALER_RIICHI_HAND, 1: '123m456m789m111p6z', 2: NOTEN_B, 3: NOTEN_C },
      draws: '5s',
      deadWall: '2s3s4s6s8s',
    }
    let state = discardKind(startRound(spec), '6z', true)
    expect(state.phase).toBe('awaitCall')
    expect(state.scores[0]).toBe(25000)
    state = act(state, { seat: 1, type: 'ron' })
    expect(state.result?.type).toBe('win')
    expect(state.players[0].riichi).toBe('none')
    expect(state.riichiSticks).toBe(0)
    if (state.result?.type !== 'win') throw new Error('화료가 아닙니다')
    expect(state.result.wins[0]?.from).toBe(0)
    // 일기통관 2판 50부(멘젠 론 10 · 단기 2 · 1p 암각 8 · 삼원패 머리 2) → 자식 론 3,200점
    expect(state.result.deltas).toEqual({ 0: -3200, 1: 3200, 2: 0, 3: 0 })
    expect(state.scores).toEqual({ 0: 21800, 1: 28200, 2: 25000, 3: 25000 })
  })
})

describe('이펫츠와 쯔모 화료', () => {
  test('리치 직후 한 바퀴 안에 쯔모하면 이펫츠, 공탁은 화료자에게', () => {
    let state = discardKind(startRound(riichiSpec('5s1z2z3z1p', { honba: 1, riichiSticks: 1 })), '6z', true)
    state = stepTimes(state, 3)
    expect(legalActions(state, 0)).toContainEqual({ seat: 0, type: 'tsumo' })
    state = act(state, { seat: 0, type: 'tsumo' })
    if (state.result?.type !== 'win') throw new Error('화료가 아닙니다')
    const win = state.result.wins[0]
    expect(win?.from).toBeNull()
    const yakuIds = win?.score.yaku.map((yaku) => yaku.id)
    expect(yakuIds).toEqual(expect.arrayContaining(['doubleRiichi', 'ippatsu', 'menzenTsumo']))
    expect(sumOf(state.result.deltas)).toBe(2000)
    expect(state.riichiSticks).toBe(0)
    expect(sumOf(state.scores)).toBe(100000 + 1000)
    expect(state.phase).toBe('ended')
    expect(legalActions(state, 0)).toEqual([])
  })

  test('자기 다음 타패를 지나면 이펫츠가 사라진다', () => {
    let state = discardKind(startRound(riichiSpec('5s1z2z3z8p8s8m9s4p')), '6z', true)
    state = stepTimes(state, 4)
    expect(state.players[0].ippatsu).toBe(false)
    state = stepTimes(state, 3)
    state = act(state, { seat: 0, type: 'tsumo' })
    if (state.result?.type !== 'win') throw new Error('화료가 아닙니다')
    const yakuIds = state.result.wins[0]?.score.yaku.map((yaku) => yaku.id)
    expect(yakuIds).toContain('doubleRiichi')
    expect(yakuIds).not.toContain('ippatsu')
  })
})

describe('Review Focus 3: 역 없는 텐파이', () => {
  test('역 없는 멘젠 텐파이는 대기패가 나와도 론 선택지가 없다', () => {
    const spec: PresetSpec = {
      hands: { 0: NOTEN_A, 1: '123m456p789s55m13s', 2: NOTEN_B, 3: NOTEN_C },
      draws: '2s',
    }
    const state = discardKind(startRound(spec), '2s')
    // 13s 로 치는 할 수 있지만 론 선택지는 없어야 한다.
    expect(legalActions(state, 1).some((action) => action.type === 'chi')).toBe(true)
    expect(legalActions(state, 1).some((action) => action.type === 'ron')).toBe(false)
  })

  test('운 손에 역이 없으면 화료형이어도 쯔모 선택지가 없다', () => {
    const spec: PresetSpec = {
      hands: { 0: '123m456p55m13s222p', 1: NOTEN_A, 2: NOTEN_B, 3: NOTEN_C },
      draws: '2s',
    }
    const closed = startRound(spec)
    expect(legalActions(closed, 0)).toContainEqual({ seat: 0, type: 'tsumo' })
    const ponTiles = closed.players[0].hand.filter((tile) => tile.kind === kind('2p'))
    const opened: RoundState = {
      ...closed,
      callMade: true,
      players: {
        ...closed.players,
        0: {
          ...closed.players[0],
          hand: closed.players[0].hand.filter((tile) => tile.kind !== kind('2p')),
          melds: [{ type: 'pon', tiles: ponTiles, calledFrom: 3 }],
        },
      },
    }
    assertConserved(opened)
    expect(legalActions(opened, 0).some((action) => action.type === 'tsumo')).toBe(false)
  })
})

test('장풍은 설정값을 따른다', () => {
  expect(startRound(riichiSpec('5s')).roundWind).toBe(EAST)
})
