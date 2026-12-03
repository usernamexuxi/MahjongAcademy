import { describe, expect, test } from 'vitest'
import { decideNormal } from '../../src/ai/normal'
import { decideWeak } from '../../src/ai/weak'
import { startMatch } from '../../src/engine/game/match'
import { applyAction } from '../../src/engine/game/round'
import type { RoundAction, RoundState, Seat } from '../../src/engine/game/types'
import { toPlayerView, type PlayerView } from '../../src/engine/game/view'
import { STANDARD_RULES } from '../../src/engine/rules/ruleset'
import { createRng } from '../../src/engine/tiles/rng'
import { assertInvariants } from '../engine/game/invariants'
import { actingSeat } from '../engine/game/randomBot'

const ROUNDS = 60
const MAX_ACTIONS_PER_ROUND = 1000
const TIMEOUT_MS = 300_000
/** 짝수 자리는 약한 AI, 홀수 자리는 보통 AI. 친 자리가 섞이도록 둘씩 번갈아 둔다. */
const WEAK_SEATS: readonly Seat[] = [0, 2]

type Decide = (view: PlayerView, rng: () => number) => RoundAction

function deciderOf(seat: Seat): Decide {
  return WEAK_SEATS.includes(seat) ? decideWeak : decideNormal
}

function playRound(round: RoundState, seed: number): RoundState {
  const rng = createRng(seed)
  let state = round
  for (let actions = 0; state.phase !== 'ended'; actions++) {
    if (actions > MAX_ACTIONS_PER_ROUND) throw new Error(`시드 ${seed}: 국이 끝나지 않습니다`)
    const seat = actingSeat(state)
    const view = toPlayerView(state, seat)
    const action = deciderOf(seat)(view, rng)
    if (!view.legal.includes(action)) throw new Error(`시드 ${seed}: 합법 목록에 없는 행동 ${JSON.stringify(action)}`)
    state = applyAction(state, action)
    assertInvariants(state, seed)
  }
  return state
}

/** 첫 쯔모를 마친 친의 뷰. 시드 3 의 친이 어느 자리든 차례인 자리에서 본다. */
function dealerView(): PlayerView {
  const round = startMatch(STANDARD_RULES, 3).round
  return toPlayerView(round, round.turn)
}

describe('decideWeak', () => {
  test('같은 시드·같은 뷰면 같은 결정을 내린다', () => {
    const view = dealerView()
    for (let seed = 1; seed <= 20; seed++) {
      expect(decideWeak(view, createRng(seed))).toBe(decideWeak(view, createRng(seed)))
    }
  })

  test('가끔은 보통 AI 와 다른(덜 좋은) 패를 버린다', () => {
    const view = dealerView()
    const differs = Array.from({ length: 40 }, (_, index) => index + 1).filter(
      (seed) => decideWeak(view, createRng(seed)) !== decideNormal(view, createRng(seed)),
    )
    expect(differs.length).toBeGreaterThan(0)
  })

  test(`약한 AI 둘·보통 AI 둘이 ${ROUNDS}국: 언제나 합법 행동이고 불변식이 지켜지며, 약한 쪽이 덜 화료한다`, () => {
    const wins: Record<'weak' | 'normal', number> = { weak: 0, normal: 0 }
    for (let seed = 1; seed <= ROUNDS; seed++) {
      const round = playRound(startMatch({ ...STANDARD_RULES, length: 'single' }, seed).round, seed)
      if (round.result?.type !== 'win') continue
      for (const win of round.result.wins) wins[WEAK_SEATS.includes(win.seat) ? 'weak' : 'normal'] += 1
    }
    expect(wins.normal).toBeGreaterThan(0)
    expect(wins.weak).toBeLessThan(wins.normal)
  }, TIMEOUT_MS)
})
