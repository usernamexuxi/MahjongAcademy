import { describe, expect, test } from 'vitest'
import { handValue, shouldFold } from '../../src/ai/defense'
import { decideNormal } from '../../src/ai/normal'
import { decideStrong, STRONG_DEFENSE } from '../../src/ai/strong'
import { toPlayerView } from '../../src/engine/game/view'
import { createRng } from '../../src/engine/tiles/rng'
import { NO_RED_RULES, NOTEN_B, NOTEN_C, NOTEN_D, startRound } from '../engine/game/roundHelpers'
import { defenseView, discardedKind, kindOf, onOwnTurn } from './defenseView'

/** 흩어진 14장(4샹텐 이상). */
const FAR_HAND = '147m258p369s123z5m6z'
/** 5s 를 버리면 1s·4s(양면), 2s 를 버리면 4s(간짱) 대기. */
const TWO_WAYS_TO_TENPAI = '123m456p789s11z23s5s'

describe('decideStrong: 위협이 없을 때', () => {
  test('보통 AI 처럼 효율대로 버리고 텐파이면 리치한다', () => {
    const state = startRound({
      hands: { 0: '123m456p789s23s11z', 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D },
      draws: '7z',
      rules: NO_RED_RULES,
    })
    const view = toPlayerView(state, 0)
    const action = decideStrong(view, createRng(1))
    expect(action).toMatchObject({ type: 'discard', riichi: true })
    expect(discardedKind(view, action)).toBe(kindOf('7z'))
  })
})

describe('decideStrong: 리치에 접기', () => {
  test('손이 멀면 현물을 버린다', () => {
    const view = onOwnTurn(defenseView({ hand: FAR_HAND, ponds: { 2: { tiles: '3z4p', riichiAt: 1 } } }))
    expect(discardedKind(view, decideStrong(view, createRng(1)))).toBe(kindOf('3z'))
  })

  test('현물이 없으면 근거 있는 덜 위험한 패(여기선 1·9 수패)를 버린다', () => {
    const view = onOwnTurn(defenseView({ hand: FAR_HAND, ponds: { 2: { tiles: '7z4p', riichiAt: 1 } } }))
    for (let seed = 1; seed <= 5; seed++) {
      expect([kindOf('1m'), kindOf('9s')]).toContain(discardedKind(view, decideStrong(view, createRng(seed))))
    }
  })

  test('접는 중이면 역패라도 퐁하지 않는다', () => {
    const base = defenseView({ hand: '123m456p78s55z1z3z9m', ponds: { 2: { tiles: '7z4p', riichiAt: 1 } } })
    const target = { seat: 1 as const, tile: { id: 200, kind: kindOf('5z'), red: false } }
    const pair = base.hand.filter((tile) => tile.kind === kindOf('5z')).map((tile) => tile.id)
    const view = {
      ...base,
      callTarget: target,
      legal: [
        { seat: 0 as const, type: 'pon' as const, tileIds: [pair[0] ?? -1, pair[1] ?? -1] as [number, number] },
        { seat: 0 as const, type: 'pass' as const },
      ],
    }
    expect(decideNormal(view, createRng(1)).type).toBe('pon')
    expect(decideStrong(view, createRng(1)).type).toBe('pass')
  })
})

describe('decideStrong: 맞서기', () => {
  test('텐파이를 지키는 패가 여럿이면 더 안전한 쪽을 버린다', () => {
    const view = onOwnTurn(defenseView({ hand: TWO_WAYS_TO_TENPAI, ponds: { 2: { tiles: '7z2s', riichiAt: 1 } } }))
    expect(discardedKind(view, decideNormal(view, createRng(1)))).toBe(kindOf('5s'))
    expect(discardedKind(view, decideStrong(view, createRng(1)))).toBe(kindOf('2s'))
  })
})

describe('맞설지 접을지', () => {
  const riichi = { 2: { tiles: '7z', riichiAt: 0 } }

  test('손 값은 도라·적도라 장수와 역패 머리·커쯔', () => {
    expect(handValue(defenseView({ hand: '123m456p78s11z', doraIndicators: '9m' }))).toBe(2)
    expect(handValue(defenseView({ hand: '123m406p78s99s' }))).toBe(1)
    expect(handValue(defenseView({ hand: '123m456p78s99s' }))).toBe(0)
  })

  test('1샹텐은 값이 있으면 맞서고 없으면 접으며, 2샹텐이면 언제나 접는다', () => {
    const oneShantenPlain = defenseView({ hand: '123m456p78s99s245m', ponds: riichi })
    const oneShantenDora = defenseView({ hand: '123m456p78s99s245m', ponds: riichi, doraIndicators: '1m' })
    const twoShantenDora = defenseView({ hand: '123m456p79s13p9m2z3z', ponds: riichi, doraIndicators: '8s' })
    expect(shouldFold(oneShantenPlain, STRONG_DEFENSE)).toBe(true)
    expect(shouldFold(oneShantenDora, STRONG_DEFENSE)).toBe(false)
    expect(shouldFold(twoShantenDora, STRONG_DEFENSE)).toBe(true)
  })

  test('위협하는 상대가 없으면 접지 않는다', () => {
    expect(shouldFold(defenseView({ hand: FAR_HAND }), STRONG_DEFENSE)).toBe(false)
  })
})
