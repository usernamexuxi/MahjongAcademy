import { describe, expect, test } from 'vitest'
import { doraIndicators } from '../../../src/engine/game/draw'
import { applyAction, createRound, legalActions } from '../../../src/engine/game/round'
import type { RoundState, Seat } from '../../../src/engine/game/types'
import { toPlayerView } from '../../../src/engine/game/view'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { actingSeat, createRandomBot } from './randomBot'
import { EAST, SEATS } from './roundHelpers'

const SEEDS = [1, 2, 3, 4, 5]

function randomRoundStates(seed: number): RoundState[] {
  const bot = createRandomBot(seed)
  let state = createRound({
    rules: STANDARD_RULES,
    seed,
    roundWind: EAST,
    dealer: 0,
    honba: 0,
    riichiSticks: 0,
    scores: { 0: 25000, 1: 25000, 2: 25000, 3: 25000 },
  })
  const states = [state]
  while (state.phase !== 'ended') {
    state = applyAction(state, bot.decide(state))
    states.push(state)
  }
  return states
}

/** 뷰를 JSON 으로 만든 문자열에 나오는 패 id 전부(Tile.id 와 행동의 tileId·tileIds). */
function idsInJson(json: string): Set<number> {
  const ids = new Set<number>()
  for (const match of json.matchAll(/"(?:id|tileId)":(\d+)/g)) ids.add(Number(match[1]))
  for (const match of json.matchAll(/"tileIds":\[(\d+),(\d+)\]/g)) {
    ids.add(Number(match[1]))
    ids.add(Number(match[2]))
  }
  return ids
}

function otherHandIds(state: RoundState, seat: Seat): number[] {
  return SEATS.filter((other) => other !== seat).flatMap((other) => state.players[other].hand.map((tile) => tile.id))
}

describe('toPlayerView', () => {
  test('국 내내 어느 자리의 뷰에도 남의 손패 id 가 하나도 없다', () => {
    for (const seed of SEEDS) {
      for (const state of randomRoundStates(seed)) {
        for (const seat of SEATS) {
          const ids = idsInJson(JSON.stringify(toPlayerView(state, seat)))
          const leaked = otherHandIds(state, seat).filter((id) => ids.has(id))
          expect(leaked, `시드 ${seed} 자리 ${seat}`).toEqual([])
        }
      }
    }
  })

  test('대기 캐시·패산·왕패·뒷도라는 담지 않는다', () => {
    const states = randomRoundStates(1)
    for (const state of states) {
      for (const seat of SEATS) {
        const json = JSON.stringify(toPlayerView(state, seat))
        expect(json).not.toContain('"waits"')
        expect(json).not.toContain('"wall"')
        expect(json).not.toContain('"live"')
        expect(json).not.toContain('"dead"')
        expect(json).not.toContain('ura')
        expect(json).not.toContain('"furiten"')
      }
    }
  })

  test('자기 손·쯔모패·공개 정보·합법 행동을 담는다', () => {
    const state = randomRoundStates(2)[0]
    if (state === undefined) throw new Error('국이 없습니다')
    const dealer = toPlayerView(state, 0)
    expect(dealer.seat).toBe(0)
    expect(dealer.hand).toEqual(state.players[0].hand)
    expect(dealer.drawn).toEqual(state.drawn)
    expect(dealer.doraIndicators).toEqual(doraIndicators(state.wall))
    expect(dealer.wallRemaining).toBe(state.wall.live.length)
    expect(dealer.seatWind).toBe(EAST)
    expect(dealer.roundWind).toBe(EAST)
    expect(dealer.scores).toEqual(state.scores)
    expect(dealer.legal).toEqual(legalActions(state, 0))
    const south = toPlayerView(state, 1)
    expect(south.drawn).toBeNull()
    expect(south.seatWind).toBe(EAST + 1)
    expect(south.legal).toEqual([])
  })

  test('선언 대기 중이면 선언 대상 타패를 담는다', () => {
    const states = randomRoundStates(3)
    const waiting = states.find((state) => state.phase === 'awaitCall' && state.kanClaim === null)
    if (waiting === undefined || waiting.lastDiscard === null) throw new Error('선언 대기 상태가 없습니다')
    const view = toPlayerView(waiting, actingSeat(waiting))
    expect(view.callTarget).toEqual({ seat: waiting.lastDiscard.seat, tile: waiting.lastDiscard.tile })
    const start = states[0]
    if (start === undefined) throw new Error('국이 없습니다')
    expect(toPlayerView(start, 0).callTarget).toBeNull()
  })
})

describe('버림패 순서', () => {
  test('네 자리 버림패의 order 를 모으면 0 부터 빠짐없이 한 번씩이다', () => {
    for (const seed of SEEDS) {
      const states = randomRoundStates(seed)
      const last = states[states.length - 1]
      if (last === undefined) throw new Error('국 상태가 없습니다')
      const orders = SEATS.flatMap((seat) => last.players[seat].pond.map((entry) => entry.order)).sort((a, b) => a - b)
      expect(orders).toEqual(orders.map((_, index) => index))
    }
  })

  test('뷰는 대국 길이를 담는다', () => {
    const first = randomRoundStates(1)[0]
    if (first === undefined) throw new Error('국 상태가 없습니다')
    expect(toPlayerView(first, 0).matchLength).toBe(STANDARD_RULES.length)
  })
})
