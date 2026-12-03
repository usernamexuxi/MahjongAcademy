import { describe, expect, test } from 'vitest'
import { decideHuman, PERSONALITIES, seatPersonalities, type Personality } from '../../src/ai/personality'
import { decideStrong } from '../../src/ai/strong'
import { chooseAgariyame, finalStandings, nextRound, startMatch, type MatchState } from '../../src/engine/game/match'
import { applyAction } from '../../src/engine/game/round'
import type { RoundAction, RoundState, Seat } from '../../src/engine/game/types'
import { toPlayerView, type PlayerView } from '../../src/engine/game/view'
import { STANDARD_RULES } from '../../src/engine/rules/ruleset'
import { createRng } from '../../src/engine/tiles/rng'
import { assertInvariants, TOTAL_POINTS } from '../engine/game/invariants'
import { actingSeat } from '../engine/game/randomBot'

type Decide = (view: PlayerView, rng: () => number) => RoundAction

const EAST_RULES = { ...STANDARD_RULES, length: 'east' as const }
const INVARIANT_MATCHES = 6
const COMPARE_MATCHES = 20
const MAX_ROUNDS = 100
const MAX_ACTIONS_PER_ROUND = 1000
const TIMEOUT_MS = 600_000

/** 0번 자리의 버릇을 재는 횟수. */
interface Habits {
  rounds: number
  calls: number
  riichis: number
  dealIns: number
  wins: number
}

interface Table {
  deciders: Record<Seat, Decide>
  checkInvariants: boolean
  habits: Habits
}

function countHabit(habits: Habits, action: RoundAction): void {
  if (action.seat !== 0) return
  if (action.type === 'pon' || action.type === 'chi') habits.calls++
  if (action.type === 'discard' && action.riichi) habits.riichis++
}

function playRound(round: RoundState, table: Table, rng: () => number): RoundState {
  let state = round
  for (let actions = 0; state.phase !== 'ended'; actions++) {
    if (actions > MAX_ACTIONS_PER_ROUND) throw new Error(`시드 ${round.seed}: 국이 끝나지 않습니다`)
    const seat = actingSeat(state)
    const view = toPlayerView(state, seat)
    const action = table.deciders[seat](view, rng)
    if (!view.legal.includes(action)) throw new Error(`합법 목록에 없는 행동 ${JSON.stringify(action)}`)
    countHabit(table.habits, action)
    state = applyAction(state, action)
    if (table.checkInvariants) assertInvariants(state, round.seed)
  }
  return state
}

function playMatch(seed: number, table: Table): MatchState {
  const rng = createRng(seed)
  let match = startMatch(EAST_RULES, seed)
  while (!match.finished) {
    if (match.history.length > MAX_ROUNDS) throw new Error(`시드 ${seed}: 대국이 끝나지 않습니다`)
    match = nextRound({ ...match, round: playRound(match.round, table, rng) })
    if (match.awaitingAgariyame) match = chooseAgariyame(match, true)
  }
  return match
}

const human =
  (personality: Personality): Decide =>
  (view, rng) =>
    decideHuman(view, rng, personality)

/** 0번 자리만 그 성격, 나머지는 강한 AI 로 같은 시드들을 둔 뒤 0번의 버릇. */
function habitsOf(personality: Personality): Habits {
  const habits: Habits = { rounds: 0, calls: 0, riichis: 0, dealIns: 0, wins: 0 }
  const deciders = { 0: human(personality), 1: decideStrong, 2: decideStrong, 3: decideStrong }
  for (let seed = 1; seed <= COMPARE_MATCHES; seed++) {
    const match = playMatch(seed, { deciders, checkInvariants: false, habits })
    for (const result of match.history) {
      habits.rounds++
      if (result.type !== 'win') continue
      if (result.wins.some((win) => win.from === 0)) habits.dealIns++
      if (result.wins.some((win) => win.seat === 0)) habits.wins++
    }
  }
  return habits
}

const perRound = (count: number, habits: Habits) => count / habits.rounds

describe('사람다운 AI 대국 시뮬레이션', () => {
  test(`자리마다 성격이 다른 4명 동풍전 ${INVARIANT_MATCHES}판: 전부 끝나고 불변식이 지켜진다`, () => {
    for (let seed = 1; seed <= INVARIANT_MATCHES; seed++) {
      const seats = seatPersonalities(seed)
      const deciders = { 0: human(seats[0]), 1: human(seats[1]), 2: human(seats[2]), 3: human(seats[3]) }
      const habits: Habits = { rounds: 0, calls: 0, riichis: 0, dealIns: 0, wins: 0 }
      const match = playMatch(seed, { deciders, checkInvariants: true, habits })
      expect(match.finished).toBe(true)
      expect(finalStandings(match).reduce((sum, standing) => sum + standing.points, 0)).toBe(TOTAL_POINTS)
    }
  }, TIMEOUT_MS)

  test(`같은 시드 ${COMPARE_MATCHES}판에서 성격마다 버릇이 다르게 드러난다`, () => {
    const all = new Map(PERSONALITIES.map((personality) => [personality, habitsOf(personality)]))
    const of = (personality: Personality) => {
      const habits = all.get(personality)
      if (habits === undefined) throw new Error(`${personality} 기록이 없습니다`)
      return habits
    }
    for (const [personality, habits] of all) {
      console.info(
        `${personality}: ${habits.rounds}국 · 울음 ${habits.calls} · 리치 ${habits.riichis} · 화료 ${habits.wins} · 방총 ${habits.dealIns}`,
      )
    }
    const caller = of('caller')
    const defender = of('defender')
    const riichiLover = of('riichiLover')
    expect(perRound(caller.calls, caller)).toBeGreaterThan(perRound(defender.calls, defender))
    expect(riichiLover.calls).toBe(0)
    expect(perRound(riichiLover.riichis, riichiLover)).toBeGreaterThan(perRound(defender.riichis, defender))
    expect(perRound(defender.dealIns, defender)).toBeLessThan(perRound(riichiLover.dealIns, riichiLover))
  }, TIMEOUT_MS)
})
