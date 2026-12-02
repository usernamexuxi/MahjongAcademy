import { describe, expect, test } from 'vitest'
import { decideNormal } from '../../src/ai/normal'
import { chooseAgariyame, finalStandings, nextRound, startMatch, type MatchState } from '../../src/engine/game/match'
import { applyAction } from '../../src/engine/game/round'
import type { RoundResult, RoundState } from '../../src/engine/game/types'
import { toPlayerView } from '../../src/engine/game/view'
import { STANDARD_RULES } from '../../src/engine/rules/ruleset'
import { createRng } from '../../src/engine/tiles/rng'
import { assertInvariants, TOTAL_POINTS } from '../engine/game/invariants'
import { actingSeat } from '../engine/game/randomBot'

const MATCHES = 50
/** 반장전이 이보다 길면 끝나지 않는 버그로 본다. */
const MAX_ROUNDS = 300
const MAX_ACTIONS_PER_ROUND = 1000
const TIMEOUT_MS = 600_000

function playRound(round: RoundState, rng: () => number, seed: number): RoundState {
  let state = round
  assertInvariants(state, seed)
  for (let actions = 0; state.phase !== 'ended'; actions++) {
    if (actions > MAX_ACTIONS_PER_ROUND) throw new Error(`시드 ${seed}: 국이 끝나지 않습니다`)
    const view = toPlayerView(state, actingSeat(state))
    const action = decideNormal(view, rng)
    // 새로 만든 행동은 엔진의 선택지와 어긋날 수 있으므로 합법 목록의 원소 그대로여야 한다.
    if (!view.legal.includes(action)) throw new Error(`시드 ${seed}: 합법 목록에 없는 행동 ${JSON.stringify(action)}`)
    state = applyAction(state, action)
    assertInvariants(state, seed)
  }
  return state
}

function playMatch(seed: number): MatchState {
  const rng = createRng(seed)
  let match = startMatch(STANDARD_RULES, seed)
  while (!match.finished) {
    if (match.history.length > MAX_ROUNDS) throw new Error(`시드 ${seed}: 대국이 끝나지 않습니다`)
    match = nextRound({ ...match, round: playRound(match.round, rng, seed) })
    if (match.awaitingAgariyame) match = chooseAgariyame(match, true)
  }
  return match
}

describe('보통 AI 대국 시뮬레이션', () => {
  test(`decideNormal 4명 반장전 ${MATCHES}판: 전부 끝나고 불변식이 지켜지며 화료가 나온다`, () => {
    const outcomes = new Map<RoundResult['type'], number>()
    for (let seed = 1; seed <= MATCHES; seed++) {
      const match = playMatch(seed)
      expect(match.finished).toBe(true)
      const standings = finalStandings(match)
      expect(standings.reduce((sum, standing) => sum + standing.points, 0)).toBe(TOTAL_POINTS)
      for (const result of match.history) outcomes.set(result.type, (outcomes.get(result.type) ?? 0) + 1)
    }
    expect(outcomes.get('win')).toBeGreaterThan(0)
  }, TIMEOUT_MS)
})
