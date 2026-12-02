import { describe, expect, test } from 'vitest'
import { doraIndicators } from '../../../src/engine/game/draw'
import type { RoundState, Seat } from '../../../src/engine/game/types'
import { parseKinds } from '../../../src/engine/tiles/notation'
import { actionsOf, discardKinds, expectPointsConserved, kindOf, respond } from './callHelpers'
import { act, discardKind, fullDraws, NO_RED_RULES, passAll, startRound, step, stepTimes } from './roundHelpers'

const PON_5Z_HANDS: Record<Seat, string> = {
  0: '159m269p369s3456z',
  1: '369m369p369s2347z',
  2: '555z1111s258m258p',
  3: '1467m147p47s2346z',
}
/** 영상패 7p·7p·7p·2s, 도라 표시패 8p, 뒷도라 8p, 깡도라 표시패 3m, 뒷 3m, 다음 깡도라 4s. */
const PON_5Z_DEAD_WALL = '777p2s88p33m4s'

function pon5zSpot(): RoundState {
  const state = startRound({ hands: PON_5Z_HANDS, draws: '9s', deadWall: PON_5Z_DEAD_WALL, rules: NO_RED_RULES })
  return discardKind(state, '5z')
}

function yakuIds(state: RoundState): string[] {
  if (state.result?.type !== 'win') throw new Error(`화료가 아닙니다: ${state.result?.type}`)
  return state.result.wins.flatMap((win) => win.score.yaku.map((yaku) => yaku.id))
}

describe('퐁(碰) 직후', () => {
  test('쿠이카에: 퐁한 패와 같은 패는 바로 버릴 수 없고, 같은 차례에 깡도 못 한다', () => {
    const state = respond(pon5zSpot(), 2, 'pon')
    expect(state.turn).toBe(2)
    expect(discardKinds(state, 2)).not.toContain(kindOf('5z'))
    expect(state.players[2].hand.filter((tile) => tile.kind === kindOf('1s'))).toHaveLength(4)
    expect(actionsOf(state, 2, 'ankan')).toEqual([])
    expect(actionsOf(state, 2, 'kakan')).toEqual([])
  })
})

describe('깡 3종 — 린샹(嶺上) 쯔모와 깡도라', () => {
  test('대명깡: 왕패에서 린샹패를 가져오고, 깡도라가 즉시 열리고, 패산이 한 장 줄어 왕패는 14장', () => {
    const before = pon5zSpot()
    const liveBefore = before.wall.live.length
    const state = respond(before, 2, 'daiminkan')
    const meld = state.players[2].melds[0]
    expect(meld?.type).toBe('minkan')
    expect(meld?.tiles).toHaveLength(4)
    expect(meld?.calledFrom).toBe(0)
    expect(state.turn).toBe(2)
    expect(state.drawn?.kind).toBe(kindOf('7p'))
    expect(state.wall.live).toHaveLength(liveBefore - 1)
    expect(state.wall.dead).toHaveLength(14)
    expect(state.wall.doraIndicatorCount).toBe(2)
    expect(doraIndicators(state.wall)).toEqual(parseKinds('8p3m'))
    expect(state.players[0].pond.at(-1)?.called).toBe(true)
    expect(state.callMade).toBe(true)
  })

  test('가깡: 퐁에 넷째 패를 더하고 깡도라 즉시, 이어서 린샹패로 안깡도 연속으로 할 수 있다', () => {
    let state = respond(pon5zSpot(), 2, 'pon')
    state = passAll(discardKind(state, '2m'))
    state = stepTimes(state, 3)
    expect(state.turn).toBe(2)
    state = act(state, { seat: 2, type: 'kakan', kind: kindOf('5z') })
    expect(state.phase).toBe('awaitDiscard')
    expect(state.players[2].melds[0]?.type).toBe('kakan')
    expect(state.players[2].melds[0]?.tiles).toHaveLength(4)
    expect(state.wall.doraIndicatorCount).toBe(2)
    expect(state.drawn?.kind).toBe(kindOf('7p'))
    state = act(state, { seat: 2, type: 'ankan', kind: kindOf('1s') })
    expect(state.players[2].melds.map((meld) => meld.type)).toEqual(['kakan', 'ankan'])
    expect(state.wall.doraIndicatorCount).toBe(3)
    expect(doraIndicators(state.wall)).toEqual(parseKinds('8p3m4s'))
    expect(state.drawn?.kind).toBe(kindOf('7p'))
    expect(state.wall.dead).toHaveLength(14)
  })

  test('안깡: 깡도라 즉시 + 린샹패로 쯔모하면 영상개화(嶺上開花), 본인 안깡이라도 천화는 깨진다', () => {
    const hands: Record<Seat, string> = {
      0: '1111m234p567p789s',
      1: '147p147s1234567z',
      2: '258p258s1234567z',
      3: '369p369s1234567z',
    }
    let state = startRound({ hands, draws: '5s', deadWall: '5s999m23m9p', rules: NO_RED_RULES })
    expect(actionsOf(state, 0, 'ankan')).toEqual([{ seat: 0, type: 'ankan', kind: kindOf('1m') }])
    state = act(state, { seat: 0, type: 'ankan', kind: kindOf('1m') })
    expect(state.players[0].melds[0]?.type).toBe('ankan')
    expect(state.players[0].melds[0]?.calledFrom).toBeNull()
    expect(state.wall.doraIndicatorCount).toBe(2)
    expect(doraIndicators(state.wall)).toEqual(parseKinds('2m9p'))
    expect(state.callMade).toBe(true)
    const before = state
    state = act(state, { seat: 0, type: 'tsumo' })
    const ids = yakuIds(state)
    expect(ids).toContain('rinshan')
    expect(ids).toContain('menzenTsumo')
    expect(ids).not.toContain('tenhou')
    expectPointsConserved(before, state)
  })
})

describe('창깡(搶槓)', () => {
  const hands: Record<Seat, string> = {
    0: '358p158s1234567z',
    1: '679p467s1234567z',
    2: '33p469p289s159m37z',
    3: '12p456m789m123s99s',
  }

  /** 2번이 0번의 3p 를 퐁하고, 넷째 3p 를 쯔모해 가깡을 선언한 상태. 3번은 12p 로 3p 대기(역 없음). */
  function kakanDeclared(): RoundState {
    const draws = fullDraws(hands, { 0: '1z', 4: '3p' }, '3p')
    let state = startRound({ hands, draws, rules: NO_RED_RULES })
    state = discardKind(state, '3p')
    expect(actionsOf(state, 3, 'ron')).toEqual([])
    state = respond(state, 2, 'pon')
    state = passAll(discardKind(state, '1m'))
    state = stepTimes(state, 3)
    expect(state.turn).toBe(2)
    return act(state, { seat: 2, type: 'kakan', kind: kindOf('3p') })
  }

  test('가깡한 패로 론할 수 있고 창깡 1판이 붙는다(역이 창깡뿐이어도 된다)', () => {
    const declared = kakanDeclared()
    expect(declared.phase).toBe('awaitCall')
    expect(actionsOf(declared, 3, 'ron')).toHaveLength(1)
    const state = act(declared, { seat: 3, type: 'ron' })
    if (state.result?.type !== 'win') throw new Error('화료가 아닙니다')
    expect(state.result.wins[0]?.from).toBe(2)
    expect(yakuIds(state)).toContain('chankan')
    expect(state.wall.doraIndicatorCount).toBe(1)
    expectPointsConserved(declared, state)
  })

  test('아무도 창깡하지 않으면 깡이 완성되고, 넘긴 사람은 동순 후리텐', () => {
    const state = act(kakanDeclared(), { seat: 3, type: 'pass' })
    expect(state.phase).toBe('awaitDiscard')
    expect(state.turn).toBe(2)
    expect(state.players[2].melds[0]?.type).toBe('kakan')
    expect(state.wall.doraIndicatorCount).toBe(2)
    expect(state.players[3].furiten.temporary).toBe(true)
  })

  test('안깡은 국사무쌍만 창깡할 수 있다', () => {
    const kokushi: Record<Seat, string> = {
      0: '111z234m567p34s66s',
      1: '19m19p19s2345677z',
      2: '234678p23578s56m',
      3: '23478m258p1479s2z',
    }
    const start = startRound({ hands: kokushi, draws: '1z', rules: NO_RED_RULES })
    const declared = act(start, { seat: 0, type: 'ankan', kind: kindOf('1z') })
    expect(declared.phase).toBe('awaitCall')
    const state = act(declared, { seat: 1, type: 'ron' })
    if (state.result?.type !== 'win') throw new Error('화료가 아닙니다')
    expect(yakuIds(state)).toContain('kokushi')
    expect(state.result.deltas).toEqual({ 0: -32000, 1: 32000, 2: 0, 3: 0 })
    expectPointsConserved(declared, state)
  })

  test('국사무쌍이 아니면 안깡한 패로 론할 수 없다', () => {
    const plain: Record<Seat, string> = {
      0: '5555m234678s123z',
      1: '46m123p456p789p99s',
      2: '17m258p1369s4567z',
      3: '238m369p258s1234z',
    }
    const start = startRound({ hands: plain, draws: '4z', rules: NO_RED_RULES })
    const state = act(start, { seat: 0, type: 'ankan', kind: kindOf('5m') })
    expect(state.phase).toBe('awaitDiscard')
    expect(state.turn).toBe(0)
    expect(state.pendingCalls).toBeNull()
    expect(state.players[0].melds[0]?.type).toBe('ankan')
  })
})

describe('리치 후 안깡', () => {
  const others = { 1: '147p147s1234567z', 2: '258p258s1234567z', 3: '369p369s1234567z' }

  function riichiThenDraw(dealer: string, fourth: string): RoundState {
    const hands: Record<Seat, string> = { 0: dealer, ...others }
    const draws = fullDraws(hands, { 0: '1z', 4: fourth }, '1234m5s')
    let state = startRound({ hands, draws, rules: NO_RED_RULES })
    state = passAll(discardKind(state, '1z', true))
    state = stepTimes(state, 3)
    expect(state.turn).toBe(0)
    expect(state.players[0].riichi).not.toBe('none')
    return state
  }

  test('대기가 바뀌지 않는 안깡은 할 수 있다(5s 단기 그대로)', () => {
    const state = riichiThenDraw('111m234p567p789s5s', '1m')
    expect(actionsOf(state, 0, 'ankan')).toEqual([{ seat: 0, type: 'ankan', kind: kindOf('1m') }])
  })

  test('대기가 바뀌는 안깡은 할 수 없다(1m·4m 대기 → 4m 대기)', () => {
    const state = riichiThenDraw('111m23m567p789s55s', '1m')
    expect(actionsOf(state, 0, 'ankan')).toEqual([])
    expect(actionsOf(state, 0, 'tsumo')).toHaveLength(1)
  })
})

describe('Review Focus 4 — 패산 끝의 깡과 울음', () => {
  const hands: Record<Seat, string> = {
    0: '1479m147s123456z',
    1: '258m159p258s3777z',
    2: '455699p369m369s1z',
    3: '368m278p1479s456z',
  }

  test('해저패를 쯔모한 뒤에는 넉 장이 있어도 깡 선택지가 없고, 마지막 타패는 치·퐁할 수 없다', () => {
    let state = startRound({ hands, draws: fullDraws(hands, { 69: '7z' }), rules: NO_RED_RULES })
    while (state.wall.live.length > 0) state = step(state)
    expect(state.turn).toBe(1)
    expect(state.players[1].hand.filter((tile) => tile.kind === kindOf('7z'))).toHaveLength(4)
    expect(actionsOf(state, 1, 'ankan')).toEqual([])
    // 2번(4556p)은 5p 를 치·퐁할 수 있는 모양이지만 국의 마지막 타패라 선택지가 없다.
    const before = state
    state = discardKind(state, '5p')
    expect(state.phase).toBe('ended')
    expect(state.result?.type).toBe('exhaustive')
    expectPointsConserved(before, state)
  })

  test('남은 패 1장에서 퐁 → 다음 자리가 해저패 쯔모 → 그 타패는 퐁·깡 불가 → 황패유국', () => {
    let state = startRound({ hands, draws: fullDraws(hands, { 68: '9p', 69: '7z' }), rules: NO_RED_RULES })
    while (state.wall.live.length > 1) state = step(state)
    expect(state.turn).toBe(0)
    state = respond(discardKind(state, '9p'), 2, 'pon')
    state = passAll(discardKind(state, '1z'))
    expect(state.turn).toBe(3)
    expect(state.wall.live).toHaveLength(0)
    expect(actionsOf(state, 3, 'ankan')).toEqual([])
    // 1번이 7z 커쯔를 쥐고 있지만 마지막 타패라 퐁·대명깡 선택지가 없다.
    const before = state
    state = discardKind(state, '7z')
    expect(state.phase).toBe('ended')
    expect(state.result?.type).toBe('exhaustive')
    expectPointsConserved(before, state)
  })
})
