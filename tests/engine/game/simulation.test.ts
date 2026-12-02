import { describe, expect, test } from 'vitest'
import { chooseAgariyame, finalStandings, nextRound, startMatch, type MatchState } from '../../../src/engine/game/match'
import { applyAction } from '../../../src/engine/game/round'
import type { RoundResult, RoundState } from '../../../src/engine/game/types'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { createRandomBot, type RandomBot } from './randomBot'
import { assertInvariants, TOTAL_POINTS } from './invariants'

const MATCHES = 200
/** 반장전이 이보다 길면 끝나지 않는 버그로 본다(연장이 계속되어도 무작위 손으로는 닿지 않는 수). */
const MAX_ROUNDS = 300
const MAX_ACTIONS_PER_ROUND = 1000
/** 이 컴퓨터에서 약 6초(샹텐 표 캐시 뒤). 느린 환경에서 기본 5초 제한에 걸리지 않도록 넉넉히 둔다. */
const TIMEOUT_MS = 300_000

function playRound(round: RoundState, bot: RandomBot, seed: number): RoundState {
  let state = round
  assertInvariants(state, seed)
  for (let actions = 0; state.phase !== 'ended'; actions++) {
    if (actions > MAX_ACTIONS_PER_ROUND) throw new Error(`시드 ${seed}: 국이 끝나지 않습니다`)
    state = applyAction(state, bot.decide(state))
    assertInvariants(state, seed)
  }
  return state
}

function playMatch(seed: number): MatchState {
  const bot = createRandomBot(seed)
  let match = startMatch(STANDARD_RULES, seed)
  while (!match.finished) {
    if (match.history.length > MAX_ROUNDS) throw new Error(`시드 ${seed}: 대국이 끝나지 않습니다`)
    match = nextRound({ ...match, round: playRound(match.round, bot, seed) })
    if (match.awaitingAgariyame) match = chooseAgariyame(match, bot.chooseEnd())
  }
  return match
}

describe('무작위 대국 시뮬레이션', () => {
  test(`반장전 ${MATCHES}판: 매 행동 뒤 136장·점수 합이 지켜지고 전부 끝난다`, () => {
    const outcomes = new Map<RoundResult['type'], number>()
    for (let seed = 1; seed <= MATCHES; seed++) {
      const match = playMatch(seed)
      expect(match.finished).toBe(true)
      const standings = finalStandings(match)
      expect(standings.reduce((sum, standing) => sum + standing.points, 0)).toBe(TOTAL_POINTS)
      expect(standings.reduce((sum, standing) => sum + standing.result * 10, 0)).toBeCloseTo(0, 6)
      for (const result of match.history) outcomes.set(result.type, (outcomes.get(result.type) ?? 0) + 1)
    }
    // 화료·황패유국 경로를 실제로 탔는지(무작위 봇이 한쪽만 타면 시험이 그 경로를 덮지 못한다).
    expect(outcomes.get('win')).toBeGreaterThan(0)
    expect(outcomes.get('exhaustive')).toBeGreaterThan(0)
  }, TIMEOUT_MS)
})
