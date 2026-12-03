import { describe, expect, test } from 'vitest'
import { resolveCalls } from '../../../src/engine/game/calls'
import { IllegalActionError, applyAction, legalActions } from '../../../src/engine/game/round'
import type { RoundAction, RoundState, Seat } from '../../../src/engine/game/types'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import {
  actionsOf,
  discardKinds,
  expectPointsConserved,
  firstAction,
  kindOf,
  respond,
  respondAll,
  withOpenMelds,
} from './callHelpers'
import { act, discardKind, fullDraws, NO_RED_RULES, passAll, playToEnd, startRound } from './roundHelpers'

const CHI_HANDS: Record<Seat, string> = {
  0: '379m147p147s1234z',
  1: '3456m258p258s677z',
  2: '458m369p369s1155z',
  3: '1246m269p369s346z',
}

/** 친이 첫 쯔모(9s) 뒤 3m 을 버린 상태. */
function afterDealerDiscards(hands: Record<Seat, string>, tile = '3m', rules = NO_RED_RULES): RoundState {
  return discardKind(startRound({ hands, draws: '9s', rules }), tile)
}

describe('치(吃)', () => {
  test('윗자리(직전 자리)의 타패만 치할 수 있다', () => {
    const state = afterDealerDiscards(CHI_HANDS)
    expect(state.phase).toBe('awaitCall')
    expect(actionsOf(state, 1, 'chi')).toHaveLength(1)
    // 2번(45m)·3번(24m)도 3m 으로 슌쯔를 만들 수 있지만 0번의 아랫자리가 아니다.
    expect(legalActions(state, 2)).toEqual([])
    expect(legalActions(state, 3)).toEqual([])
  })

  test('치하면 울음이 생기고, 버림패는 울림 표시, 쯔모 없이 우는 사람 차례', () => {
    const state = respond(afterDealerDiscards(CHI_HANDS), 1, 'chi')
    const caller = state.players[1]
    expect(state.phase).toBe('awaitDiscard')
    expect(state.turn).toBe(1)
    expect(state.drawn).toBeNull()
    expect(state.callMade).toBe(true)
    expect(caller.hand).toHaveLength(11)
    expect(caller.melds).toHaveLength(1)
    expect(caller.melds[0]?.type).toBe('chi')
    expect(caller.melds[0]?.calledFrom).toBe(0)
    expect(caller.melds[0]?.tiles.map((tile) => tile.kind).sort()).toEqual([2, 3, 4])
    expect(state.players[0].pond.at(-1)?.called).toBe(true)
  })

  test('쿠이카에: 45m 으로 3m 을 치면 3m(같은 패)과 6m(스지 반대쪽)을 바로 버릴 수 없다', () => {
    const state = respond(afterDealerDiscards(CHI_HANDS), 1, 'chi')
    const kinds = discardKinds(state, 1)
    expect(kinds).not.toContain(kindOf('3m'))
    expect(kinds).not.toContain(kindOf('6m'))
    expect(kinds).toContain(kindOf('2p'))
    const banned = state.players[1].hand.find((tile) => tile.kind === kindOf('3m'))
    if (banned === undefined) throw new Error('손에 3m 이 없습니다')
    expect(() => applyAction(state, { seat: 1, type: 'discard', tileId: banned.id, riichi: false })).toThrow(
      IllegalActionError,
    )
  })

  test('쿠이카에 때문에 버릴 패가 하나도 남지 않으면 치 선택지 자체가 없다', () => {
    const melds = [
      { type: 'pon' as const, tiles: '222p', from: 2 as Seat },
      { type: 'pon' as const, tiles: '888s', from: 3 as Seat },
      { type: 'pon' as const, tiles: '777z', from: 2 as Seat },
    ]
    const hands = (rest: string) => ({ ...CHI_HANDS, 1: `${rest}222p888s777z` })
    const blocked = withOpenMelds(startRound({ hands: hands('4566m'), draws: '9s', rules: NO_RED_RULES }), 1, melds)
    expect(actionsOf(discardKind(blocked, '3m'), 1, 'chi')).toEqual([])
    const open = withOpenMelds(startRound({ hands: hands('4567m'), draws: '9s', rules: NO_RED_RULES }), 1, melds)
    expect(actionsOf(discardKind(open, '3m'), 1, 'chi')).toHaveLength(1)
  })

  test('빨간 5를 쓰는 치와 일반 5를 쓰는 치는 별개 선택지다', () => {
    const hands: Record<Seat, string> = {
      0: '379m147p147s1234z',
      1: '405m258p258s6777z',
      2: '268m369p369s1155z',
      3: '178m269p369s3456z',
    }
    const state = afterDealerDiscards(hands, '3m', STANDARD_RULES)
    const chis = actionsOf(state, 1, 'chi')
    expect(chis).toHaveLength(2)
    const usesRed = chis.map((action) => {
      if (action.type !== 'chi') throw new Error('치가 아닙니다')
      return action.tileIds.some((id) => state.players[1].hand.find((tile) => tile.id === id)?.red === true)
    })
    expect(usesRed.sort()).toEqual([false, true])
  })
})

const PON_HANDS: Record<Seat, string> = {
  0: '379m147p147s1234z',
  1: '456m258p258s5677z',
  2: '3389m369p369s115z',
  3: '1246m269p369s346z',
}

describe('선언 우선순위', () => {
  test('resolveCalls: 론 > 퐁·깡 > 치, 론은 방총자 다음 자리부터 순서대로 전부', () => {
    const chi: RoundAction = { seat: 1, type: 'chi', tileIds: [12, 16] }
    const pon: RoundAction = { seat: 2, type: 'pon', tileIds: [8, 9] }
    const kan: RoundAction = { seat: 3, type: 'daiminkan' }
    const ron = (seat: Seat): RoundAction => ({ seat, type: 'ron' })
    const pass = (seat: Seat): RoundAction => ({ seat, type: 'pass' })
    expect(resolveCalls({ 1: chi, 2: pon }, 0)).toEqual([pon])
    expect(resolveCalls({ 1: chi, 3: kan }, 0)).toEqual([kan])
    expect(resolveCalls({ 1: pon, 2: ron(2) }, 0)).toEqual([ron(2)])
    expect(resolveCalls({ 0: ron(0), 1: ron(1), 3: ron(3) }, 2)).toEqual([ron(3), ron(0), ron(1)])
    expect(resolveCalls({ 1: pass(1), 2: pass(2) }, 0)).toEqual([])
  })

  test('같은 타패에 치와 퐁이 걸리면 퐁이 이긴다', () => {
    const state = respondAll(afterDealerDiscards(PON_HANDS), { 1: 'chi', 2: 'pon' })
    expect(state.turn).toBe(2)
    expect(state.players[2].melds[0]?.type).toBe('pon')
    expect(state.players[1].melds).toEqual([])
    expect(state.players[1].hand).toHaveLength(13)
  })
})

/** 4p 를 기다리는 손 셋. W1 은 백(白), W2·W3 은 핑후·일기통관. */
const W1 = '555z789m345s66s56p'
const W2 = '123m456m789m11p23p'
const W3 = '123s456s789s44p56p'
const RON_DEALER = '49p11223346677z'
/** 영상패 4장 다음이 도라 표시패 3z(도라 4z) — 화료자 누구도 4z 가 없다. */
const RON_DEAD_WALL = '2228m3z'

function ronSpot(hands: Record<Seat, string>, extra: { honba?: number; riichiSticks?: number } = {}): RoundState {
  const state = startRound({ hands, draws: '8p', deadWall: RON_DEAD_WALL, rules: NO_RED_RULES, ...extra })
  return discardKind(state, '4p')
}

describe('Review Focus 5 — 동시 선언', () => {
  test('1번 퐁 + 2번 론 → 론만 처리된다', () => {
    const hands: Record<Seat, string> = { 0: RON_DEALER, 1: '44p11455m778899s', 2: W2, 3: '123s456s789s379p5z' }
    const before = ronSpot(hands)
    expect(actionsOf(before, 1, 'pon')).toHaveLength(1)
    const state = respondAll(before, { 1: 'pon', 2: 'ron' })
    if (state.result?.type !== 'win') throw new Error(`화료가 아닙니다: ${state.result?.type}`)
    expect(state.result.wins.map((win) => win.seat)).toEqual([2])
    expect(state.players[1].melds).toEqual([])
    expectPointsConserved(before, state)
  })

  test('2·3번 동시 론 → 둘 다 화료, 본장·공탁은 방총자에서 가까운 2번만', () => {
    const hands: Record<Seat, string> = { 0: RON_DEALER, 1: '114455m778899s5z', 2: W2, 3: W3 }
    const before = ronSpot(hands, { honba: 1, riichiSticks: 2 })
    const state = respondAll(before, { 2: 'ron', 3: 'ron' })
    if (state.result?.type !== 'win') throw new Error(`화료가 아닙니다: ${state.result?.type}`)
    expect(state.result.wins.map((win) => win.seat)).toEqual([2, 3])
    // 둘 다 핑후·일기통관 3판 30부 = 3900. 2번만 본장 300 + 공탁 2000.
    expect(state.result.deltas).toEqual({ 0: -8100, 1: 0, 2: 6200, 3: 3900 })
    expect(state.riichiSticks).toBe(0)
    expectPointsConserved(before, state)
  })

  test('세 명이 론하면 트리플론 유국: 점수 이동 없음, 공탁은 남는다', () => {
    const hands: Record<Seat, string> = { 0: RON_DEALER, 1: W1, 2: W2, 3: W3 }
    const before = ronSpot(hands, { riichiSticks: 1 })
    const state = respondAll(before, { 1: 'ron', 2: 'ron', 3: 'ron' })
    expect(state.phase).toBe('ended')
    expect(state.result).toEqual({ type: 'abortive', reason: 'tripleRon', deltas: { 0: 0, 1: 0, 2: 0, 3: 0 } })
    expect(state.scores).toEqual(before.scores)
    expect(state.riichiSticks).toBe(1)
    expectPointsConserved(before, state)
  })
})

describe('울음과 리치·일발', () => {
  const hands: Record<Seat, string> = {
    0: '123m456m789m11p23p',
    1: '456s258p1234567z',
    2: '369p147s1234567z',
    3: '238s479p1234567z',
  }

  test('리치 선언패를 치하면 리치가 먼저 성립(리치봉 지불)하고, 울음이 일발을 없앤다', () => {
    const declared = discardKind(startRound({ hands, draws: '7s', rules: NO_RED_RULES }), '7s', true)
    const state = respond(declared, 1, 'chi')
    expect(state.players[0].riichi).toBe('double')
    expect(state.players[0].ippatsu).toBe(false)
    expect(state.scores[0]).toBe(24000)
    expect(state.riichiSticks).toBe(1)
    expect(state.callMade).toBe(true)
    // 쿠이카에: 56s 로 7s 를 쳤으니 7s·4s 는 바로 버릴 수 없다.
    expect(discardKinds(state, 1)).not.toContain(kindOf('4s'))
  })
})

describe('대기패를 울음이 이미 다 쓴 경우', () => {
  test('백(白) 퐁 + 백 단기는 노텐이다(황패유국 텐파이에서 빠진다)', () => {
    const hands: Record<Seat, string> = {
      0: '147p147s1234567z',
      1: '555z123m456m789m1p',
      2: '2589p258s123467z',
      3: '1m369p369s123467z',
    }
    let state = startRound({ hands, draws: fullDraws(hands, {}), rules: NO_RED_RULES })
    state = respond(discardKind(state, '5z'), 1, 'pon')
    state = passAll(discardKind(state, '1p'))
    expect(state.players[1].waits).toEqual([])
    state = playToEnd(state)
    if (state.result?.type !== 'exhaustive') throw new Error(`황패유국이 아닙니다: ${state.result?.type}`)
    expect(state.result.tenpai).not.toContain(1)
  })
})

describe('합법 행동 검증', () => {
  test('선택지에 없는 울음은 IllegalActionError', () => {
    const state = afterDealerDiscards(CHI_HANDS)
    expect(() => act(state, { seat: 1, type: 'pon', tileIds: [0, 1] })).toThrow(IllegalActionError)
    expect(() => act(state, { ...firstAction(state, 1, 'chi'), seat: 2 })).toThrow(IllegalActionError)
  })
})

/** 친이 첫 쯔모 9s 뒤 일반 5m 을 버린다. 2번 손의 5m 묶음(fives)만 바꿔 가며 퐁 선택지를 본다. */
function ponFiveSpot(fives: string, discard = '5m'): RoundState {
  const hands: Record<Seat, string> = {
    0: `${discard}379m147p147s123z`,
    1: '289m258p258s5677z',
    // 2번 손이 13장이 되게 자패로 채운다.
    2: `${fives}369p369s${'11457'.slice(0, 13 - 6 - (fives.length - 1))}z`,
    3: '1246m269p369s346z',
  }
  return discardKind(startRound({ hands, draws: '9s', rules: STANDARD_RULES }), discard)
}

function ponIds(action: RoundAction): number[] {
  if (action.type !== 'pon') throw new Error('퐁이 아닙니다')
  return action.tileIds
}

function isRed(state: RoundState, seat: Seat, id: number): boolean {
  return state.players[seat].hand.find((tile) => tile.id === id)?.red === true
}

describe('퐁(碰)과 빨간 5', () => {
  test('빨간 5와 일반 5 둘이 있으면 "일반 둘" / "빨강 포함" 두 선택지', () => {
    const state = ponFiveSpot('055m')
    const pons = actionsOf(state, 2, 'pon')
    expect(pons).toHaveLength(2)
    expect(pons.map((action) => ponIds(action).some((id) => isRed(state, 2, id)))).toEqual([false, true])
  })

  test('일반 둘로 퐁하면 빨간 5는 손에 남는다', () => {
    const state = ponFiveSpot('055m')
    const plain = actionsOf(state, 2, 'pon').find((action) => !ponIds(action).some((id) => isRed(state, 2, id)))
    if (plain === undefined) throw new Error('일반 퐁이 없습니다')
    const after = passAll(act(state, plain))
    const meld = after.players[2].melds[0]
    expect(meld?.type).toBe('pon')
    expect(meld?.tiles.some((tile) => tile.red)).toBe(false)
    expect(after.players[2].hand.some((tile) => tile.kind === kindOf('5m') && tile.red)).toBe(true)
  })

  test('빨강 포함으로 퐁하면 울음에 빨간 5가 들어간다', () => {
    const state = ponFiveSpot('055m')
    const red = actionsOf(state, 2, 'pon').find((action) => ponIds(action).some((id) => isRed(state, 2, id)))
    if (red === undefined) throw new Error('빨강 퐁이 없습니다')
    const after = passAll(act(state, red))
    expect(after.players[2].melds[0]?.tiles.filter((tile) => tile.red)).toHaveLength(1)
    const fivesLeft = after.players[2].hand.filter((tile) => tile.kind === kindOf('5m'))
    expect(fivesLeft.map((tile) => tile.red)).toEqual([false])
  })

  test('결과가 같으면 선택지는 하나: 빨강+일반 한 장씩, 일반만, 일반 셋', () => {
    expect(actionsOf(ponFiveSpot('05m'), 2, 'pon')).toHaveLength(1)
    expect(actionsOf(ponFiveSpot('55m'), 2, 'pon')).toHaveLength(1)
    const three = ponFiveSpot('555m', '0m')
    expect(actionsOf(three, 2, 'pon')).toHaveLength(1)
    expect(actionsOf(three, 2, 'daiminkan')).toHaveLength(1)
  })

  test('선택지에 없는 패로 하는 퐁은 IllegalActionError', () => {
    const state = ponFiveSpot('055m')
    const other = state.players[2].hand.find((tile) => tile.kind !== kindOf('5m'))
    const pon = actionsOf(state, 2, 'pon')[0]
    if (other === undefined || pon === undefined) throw new Error('준비가 잘못됐습니다')
    const [first] = ponIds(pon)
    expect(() => act(state, { seat: 2, type: 'pon', tileIds: [first ?? -1, other.id] })).toThrow(IllegalActionError)
  })
})
