import { describe, expect, test } from 'vitest'
import { decideNormal } from '../../src/ai/normal'
import type { RoundAction, RoundState, Seat } from '../../src/engine/game/types'
import { toPlayerView, type PlayerView } from '../../src/engine/game/view'
import { parseKinds } from '../../src/engine/tiles/notation'
import { createRng } from '../../src/engine/tiles/rng'
import {
  discardKind,
  ITTSU_WAIT_14P,
  NO_RED_RULES,
  NOTEN_A,
  NOTEN_B,
  NOTEN_C,
  NOTEN_D,
  startRound,
} from '../engine/game/roundHelpers'

const EVEN: Record<Seat, number> = { 0: 25000, 1: 25000, 2: 25000, 3: 25000 }
/** 동 1장 텐파이: 7z 를 버리면 1s·4s 대기. */
const TENPAI_PLUS_7Z = '123m456p789s23s11z'
/** 5s 를 버리면 1s·4s(양면), 2s 를 버리면 4s(간짱) 대기. */
const TWO_WAYS_TO_TENPAI = '123m456p789s11z23s'
/** 백(5z) 한 쌍과 9s 한 쌍이 있는 3샹텐. 남(南) 자리에 둔다. */
const PAIRS_55Z_99S = '13m46m79p24s99s55z1z'

function decide(state: RoundState, seat: Seat): RoundAction {
  return decideNormal(toPlayerView(state, seat), createRng(1))
}

function discardedKind(view: PlayerView, action: RoundAction): number {
  if (action.type !== 'discard') throw new Error(`타패가 아닙니다: ${action.type}`)
  const tile = view.hand.find((candidate) => candidate.id === action.tileId)
  if (tile === undefined) throw new Error('손에 없는 패를 버렸습니다')
  return tile.kind
}

function kindOf(notation: string): number {
  const kind = parseKinds(notation)[0]
  if (kind === undefined) throw new Error(`패 표기가 비었습니다: ${notation}`)
  return kind
}

function dealerDraws(hand: string, draw: string, scores = EVEN): RoundState {
  return startRound({ hands: { 0: hand, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, draws: draw, rules: NO_RED_RULES, scores })
}

describe('decideNormal: 화료', () => {
  test('쯔모할 수 있으면 쯔모한다', () => {
    const state = startRound({
      hands: { 0: ITTSU_WAIT_14P, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D },
      draws: '1p',
      rules: NO_RED_RULES,
    })
    expect(decide(state, 0).type).toBe('tsumo')
  })

  test('론할 수 있으면 론한다', () => {
    const start = startRound({
      hands: { 0: NOTEN_A, 1: ITTSU_WAIT_14P, 2: NOTEN_C, 3: NOTEN_D },
      draws: '9s',
      rules: NO_RED_RULES,
    })
    const state = discardKind(start, '4p')
    expect(state.phase).toBe('awaitCall')
    expect(decide(state, 1).type).toBe('ron')
  })
})

describe('decideNormal: 타패', () => {
  test('샹텐이 가장 낮아지는 패를 버린다: 7z 를 버려 텐파이', () => {
    const view = toPlayerView(dealerDraws(TENPAI_PLUS_7Z, '7z'), 0)
    expect(discardedKind(view, decideNormal(view, createRng(1)))).toBe(kindOf('7z'))
  })

  test('샹텐이 같으면 유효패가 더 많은 쪽: 2s 보다 5s 를 버린다', () => {
    const view = toPlayerView(dealerDraws(TWO_WAYS_TO_TENPAI, '5s'), 0)
    // 동점이면 rng 로 고르므로 시드 하나로는 우연히 맞을 수 있다.
    for (let seed = 1; seed <= 10; seed++) {
      expect(discardedKind(view, decideNormal(view, createRng(seed)))).toBe(kindOf('5s'))
    }
  })

  test('멘젠 텐파이·1000점 이상이면 리치한다', () => {
    const action = decide(dealerDraws(TENPAI_PLUS_7Z, '7z'), 0)
    expect(action).toMatchObject({ type: 'discard', riichi: true })
  })

  test('1000점 미만이면 리치하지 않고 텐파이로 버린다', () => {
    const state = dealerDraws(TENPAI_PLUS_7Z, '7z', { 0: 900, 1: 33100, 2: 33000, 3: 33000 })
    const view = toPlayerView(state, 0)
    const action = decideNormal(view, createRng(1))
    expect(action).toMatchObject({ type: 'discard', riichi: false })
    expect(discardedKind(view, action)).toBe(kindOf('7z'))
  })

  test('고른 행동은 언제나 합법 행동 목록의 원소다', () => {
    const view = toPlayerView(dealerDraws(TENPAI_PLUS_7Z, '7z'), 0)
    expect(view.legal).toContain(decideNormal(view, createRng(1)))
  })
})

describe('decideNormal: 울기', () => {
  function afterDealerDiscard(draw: string, discard: string): RoundState {
    const start = startRound({
      hands: { 0: NOTEN_B, 1: PAIRS_55Z_99S, 2: NOTEN_A, 3: NOTEN_D },
      draws: draw,
      rules: NO_RED_RULES,
    })
    const state = discardKind(start, discard)
    expect(state.phase).toBe('awaitCall')
    return state
  }

  test('역패(백) 퐁은 한다', () => {
    expect(decide(afterDealerDiscard('9m', '5z'), 1).type).toBe('pon')
  })

  test('역이 확정되지 않는 퐁(9s)은 하지 않는다', () => {
    const state = afterDealerDiscard('9s', '9s')
    expect(toPlayerView(state, 1).legal.map((action) => action.type)).toContain('pon')
    expect(decide(state, 1).type).toBe('pass')
  })
})

describe('decideNormal: 수비', () => {
  /** 2번 자리가 safeKind 를 버리고 리치했다고 놓은 뷰. 패 id 는 실제 패(0~135)와 겹치지 않게 둔다. */
  function withRiichiOpponent(view: PlayerView, safeKind: number): PlayerView {
    const pond = [{ tile: { id: 1000, kind: safeKind, red: false }, called: false, riichi: true, order: 0 }]
    return { ...view, ponds: { ...view.ponds, 2: pond }, riichi: { ...view.riichi, 2: 'riichi' } }
  }

  test('리치한 상대가 있고 2샹텐 이상이면 그 상대의 현물을 버린다', () => {
    const view = toPlayerView(dealerDraws(NOTEN_A, '9s'), 0)
    const safe = kindOf('4p')
    expect(discardedKind(view, decideNormal(view, createRng(1)))).not.toBe(safe)
    const defended = withRiichiOpponent(view, safe)
    expect(discardedKind(defended, decideNormal(defended, createRng(1)))).toBe(safe)
  })

  test('1샹텐 이하면 현물이 있어도 효율대로 버린다', () => {
    const view = withRiichiOpponent(toPlayerView(dealerDraws(TENPAI_PLUS_7Z, '7z'), 0), kindOf('1m'))
    expect(discardedKind(view, decideNormal(view, createRng(1)))).toBe(kindOf('7z'))
  })
})
