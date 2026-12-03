import { describe, expect, test } from 'vitest'
import { decideNormal } from '../../src/ai/normal'
import { decideStrong } from '../../src/ai/strong'
import { decideStrongest } from '../../src/ai/strongest'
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
const INVARIANT_MATCHES = 10
const COMPARE_MATCHES = 40
const MAX_ROUNDS = 100
const MAX_ACTIONS_PER_ROUND = 1000
const TIMEOUT_MS = 600_000

interface Tally {
  rounds: number
  dealIns: number
  wins: number
}

interface Table {
  deciders: Record<Seat, Decide>
  /** 불변식 검사는 느려서 비교 시뮬레이션에서는 끈다(같은 엔진을 불변식 시뮬레이션이 따로 본다). */
  checkInvariants: boolean
}

function playRound(round: RoundState, table: Table, rng: () => number): RoundState {
  let state = round
  for (let actions = 0; state.phase !== 'ended'; actions++) {
    if (actions > MAX_ACTIONS_PER_ROUND) throw new Error(`시드 ${round.seed}: 국이 끝나지 않습니다`)
    const seat = actingSeat(state)
    const view = toPlayerView(state, seat)
    const action = table.deciders[seat](view, rng)
    if (!view.legal.includes(action)) throw new Error(`합법 목록에 없는 행동 ${JSON.stringify(action)}`)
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

/** 0번 자리만 decide, 나머지는 보통 AI 로 같은 시드들을 둔 뒤 0번의 방총·화료 횟수. */
function tallySeatZero(decide: Decide): Tally {
  const tally: Tally = { rounds: 0, dealIns: 0, wins: 0 }
  for (let seed = 1; seed <= COMPARE_MATCHES; seed++) {
    const deciders = { 0: decide, 1: decideNormal, 2: decideNormal, 3: decideNormal }
    const match = playMatch(seed, { deciders, checkInvariants: false })
    for (const result of match.history) {
      tally.rounds++
      if (result.type !== 'win') continue
      if (result.wins.some((win) => win.from === 0)) tally.dealIns++
      if (result.wins.some((win) => win.seat === 0)) tally.wins++
    }
  }
  return tally
}

describe('강한·최강 AI 대국 시뮬레이션', () => {
  test.each([
    ['강한', decideStrong],
    ['최강', decideStrongest],
  ])(`%s AI 4명 동풍전 ${INVARIANT_MATCHES}판: 전부 끝나고 불변식이 지켜진다`, (_, decide) => {
    for (let seed = 1; seed <= INVARIANT_MATCHES; seed++) {
      const match = playMatch(seed, { deciders: { 0: decide, 1: decide, 2: decide, 3: decide }, checkInvariants: true })
      expect(match.finished).toBe(true)
      expect(finalStandings(match).reduce((sum, standing) => sum + standing.points, 0)).toBe(TOTAL_POINTS)
    }
  }, TIMEOUT_MS)

  test(`같은 시드 ${COMPARE_MATCHES}판에서 강한 AI 는 보통 AI 보다 방총이 적다`, () => {
    const normal = tallySeatZero(decideNormal)
    const strong = tallySeatZero(decideStrong)
    console.info(`방총: 보통 ${normal.dealIns}/${normal.rounds}국 · 강함 ${strong.dealIns}/${strong.rounds}국`)
    console.info(`화료: 보통 ${normal.wins} · 강함 ${strong.wins}`)
    expect(strong.dealIns / strong.rounds).toBeLessThan(normal.dealIns / normal.rounds)
  }, TIMEOUT_MS)
})
