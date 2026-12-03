import { describe, expect, test } from 'vitest'
import { chooseAgariyame, finalStandings, nextRound, previewNextRound, startMatch, type MatchState } from '../../../src/engine/game/match'
import type { RoundResult, Seat, WinRecord } from '../../../src/engine/game/types'
import { STANDARD_RULES, type RuleSet } from '../../../src/engine/rules/ruleset'
import type { ScoreResult } from '../../../src/engine/scoring/evaluate'
import { EAST } from './roundHelpers'

const SOUTH = 28
const ZERO: Record<Seat, 0> = { 0: 0, 1: 0, 2: 0, 3: 0 }
const EVEN: Record<Seat, number> = { 0: 25000, 1: 25000, 2: 25000, 3: 25000 }

/** 대국 층은 화료자 자리만 읽으므로 점수 내용은 아무것이나 둔다. */
const ANY_SCORE: ScoreResult = {
  yaku: [],
  dora: 0,
  uraDora: 0,
  redDora: 0,
  han: 1,
  fu: 30,
  fuItems: [],
  limit: null,
  yakumanCount: 0,
  base: 240,
}

function winOf(seat: Seat, from: Seat | null): WinRecord {
  return { seat, from, score: ANY_SCORE, uraIndicators: [], liable: null }
}

function win(winners: Seat[], from: Seat | null): RoundResult {
  return { type: 'win', wins: winners.map((seat) => winOf(seat, from)), deltas: { ...ZERO } }
}

function exhaustive(tenpai: Seat[]): RoundResult {
  return { type: 'exhaustive', tenpai, nagashi: [], deltas: { ...ZERO } }
}

const ABORTIVE: RoundResult = { type: 'abortive', reason: 'kyuushu', deltas: ZERO }

interface EndSpec {
  scores?: Record<Seat, number>
  riichiSticks?: number
}

/** 지금 국을 주어진 결과로 끝난 상태로 바꾼다. 실제 국의 정산은 round 시험이 맡는다. */
function endWith(match: MatchState, result: RoundResult, spec: EndSpec = {}): MatchState {
  const round = {
    ...match.round,
    phase: 'ended' as const,
    result,
    scores: spec.scores ?? match.round.scores,
    riichiSticks: spec.riichiSticks ?? match.round.riichiSticks,
  }
  return { ...match, round }
}

function next(seat: Seat): Seat {
  return ((seat + 1) % 4) as Seat
}

/** 자식이 친에게 론해서 친이 넘어간다(점수는 그대로). */
function childWins(match: MatchState): MatchState {
  return nextRound(endWith(match, win([next(match.dealer)], match.dealer)))
}

function advance(match: MatchState, times: number): MatchState {
  let out = match
  for (let i = 0; i < times; i++) out = childWins(out)
  return out
}

function matchOf(length: RuleSet['length'], seed = 11): MatchState {
  return startMatch({ ...STANDARD_RULES, length }, seed)
}

/** 친이 1위인 점수(나머지는 합이 맞게 나눈다). */
function dealerLeads(dealer: Seat): Record<Seat, number> {
  const scores = { 0: 24000, 1: 24000, 2: 24000, 3: 24000 }
  scores[dealer] = 28000
  return scores
}

describe('startMatch', () => {
  test('동1국·본장 0·공탁 0·시작 점수로 시작하고 첫 국의 친은 처음 친이다', () => {
    const match = matchOf('south')
    expect(match.roundWind).toBe(EAST)
    expect(match.roundNumber).toBe(1)
    expect(match.dealer).toBe(match.startDealer)
    expect(match.honba).toBe(0)
    expect(match.riichiSticks).toBe(0)
    expect(match.scores).toEqual(EVEN)
    expect(match.history).toEqual([])
    expect(match.finished).toBe(false)
    expect(match.awaitingAgariyame).toBe(false)
    expect(match.round.dealer).toBe(match.dealer)
    expect(match.round.roundWind).toBe(EAST)
    expect(match.round.scores).toEqual(EVEN)
  })

  test('같은 시드면 처음 친과 패산이 같고, 시드에 따라 네 자리 모두 처음 친이 될 수 있다', () => {
    const a = matchOf('south', 5)
    const b = matchOf('south', 5)
    expect(a.startDealer).toBe(b.startDealer)
    expect(a.round.wall).toEqual(b.round.wall)
    const dealers = new Set(Array.from({ length: 40 }, (_, seed) => matchOf('south', seed).startDealer))
    expect(dealers.size).toBe(4)
  })
})

describe('nextRound — 친 연장과 본장', () => {
  test('친 화료 → 연장, 본장 +1', () => {
    const start = matchOf('south')
    const match = nextRound(endWith(start, win([start.dealer], null)))
    expect(match.dealer).toBe(start.dealer)
    expect(match.roundNumber).toBe(1)
    expect(match.honba).toBe(1)
    expect(match.round.honba).toBe(1)
    expect(match.round.dealer).toBe(start.dealer)
  })

  test('친 텐파이 유국 → 연장, 본장 +1', () => {
    const start = matchOf('south')
    const match = nextRound(endWith(start, exhaustive([start.dealer])))
    expect(match.dealer).toBe(start.dealer)
    expect(match.honba).toBe(1)
  })

  test('자식 화료 → 친 이동, 본장 0', () => {
    const start = nextRound(endWith(matchOf('south'), ABORTIVE))
    expect(start.honba).toBe(1)
    const match = childWins(start)
    expect(match.dealer).toBe(next(start.dealer))
    expect(match.roundNumber).toBe(2)
    expect(match.honba).toBe(0)
    expect(match.round.dealer).toBe(match.dealer)
  })

  test('자식만 텐파이한 유국(친 노텐) → 친 이동, 본장 +1', () => {
    const start = matchOf('south')
    const match = nextRound(endWith(start, exhaustive([next(start.dealer)])))
    expect(match.dealer).toBe(next(start.dealer))
    expect(match.roundNumber).toBe(2)
    expect(match.honba).toBe(1)
  })

  test('도중유국 → 연장, 본장 +1', () => {
    const start = matchOf('south')
    const match = nextRound(endWith(start, ABORTIVE))
    expect(match.dealer).toBe(start.dealer)
    expect(match.honba).toBe(1)
  })

  test('더블론에 친이 끼어 있으면 연장', () => {
    const start = matchOf('south')
    const discarder = next(start.dealer)
    const match = nextRound(endWith(start, win([start.dealer, next(discarder)], discarder)))
    expect(match.dealer).toBe(start.dealer)
    expect(match.honba).toBe(1)
  })

  test('끝난 국의 점수·공탁을 그대로 옮긴다(정산을 다시 하지 않는다)', () => {
    const start = matchOf('south')
    const scores = { 0: 22000, 1: 26000, 2: 24000, 3: 26000 }
    const match = nextRound(endWith(start, exhaustive([]), { scores, riichiSticks: 2 }))
    expect(match.scores).toEqual(scores)
    expect(match.riichiSticks).toBe(2)
    expect(match.round.scores).toEqual(scores)
    expect(match.round.riichiSticks).toBe(2)
    expect(match.history).toHaveLength(1)
  })

  test('끝나지 않은 국·끝난 대국에서는 넘어가지 않는다', () => {
    const start = matchOf('south')
    expect(() => nextRound(start)).toThrow()
    const finished = nextRound(endWith(matchOf('single'), ABORTIVE))
    expect(finished.finished).toBe(true)
    expect(() => nextRound(finished)).toThrow()
  })
})

describe('nextRound — 대국 길이', () => {
  test("'single' 은 1국 후 종료", () => {
    const match = nextRound(endWith(matchOf('single'), exhaustive([])))
    expect(match.finished).toBe(true)
    expect(match.history).toHaveLength(1)
  })

  test("'east' 는 동4국 후 종료", () => {
    const east4 = advance(matchOf('east'), 3)
    expect([east4.roundWind, east4.roundNumber, east4.finished]).toEqual([EAST, 4, false])
    expect(childWins(east4).finished).toBe(true)
  })

  test("'south' 는 동4국 뒤 남1국으로 넘어가고 남4국 후 종료", () => {
    const start = matchOf('south')
    const south1 = advance(start, 4)
    expect([south1.roundWind, south1.roundNumber, south1.dealer]).toEqual([SOUTH, 1, start.startDealer])
    expect(south1.round.roundWind).toBe(SOUTH)
    const south4 = advance(south1, 3)
    expect([south4.roundWind, south4.roundNumber, south4.finished]).toEqual([SOUTH, 4, false])
    expect(childWins(south4).finished).toBe(true)
  })
})

describe('nextRound — 들통(0점 미만)', () => {
  test('누가 0점 미만이면 그 국 뒤 바로 종료', () => {
    const scores = { 0: -100, 1: 40000, 2: 30100, 3: 30000 }
    const match = nextRound(endWith(matchOf('south'), exhaustive([]), { scores }))
    expect(match.finished).toBe(true)
    expect(match.scores).toEqual(scores)
  })

  test('0점 딱은 계속한다', () => {
    const scores = { 0: 0, 1: 40000, 2: 30000, 3: 30000 }
    const match = nextRound(endWith(matchOf('south'), exhaustive([]), { scores }))
    expect(match.finished).toBe(false)
  })
})

describe('오라스 화료중지·텐파이중지', () => {
  const allLast = (): MatchState => advance(matchOf('south'), 7)

  test('오라스 친이 화료해서 1위 → awaitingAgariyame', () => {
    const last = allLast()
    const match = nextRound(endWith(last, win([last.dealer], null), { scores: dealerLeads(last.dealer) }))
    expect(match.awaitingAgariyame).toBe(true)
    expect(match.finished).toBe(false)
    expect(match.honba).toBe(1)
    expect(() => nextRound(match)).toThrow()
  })

  test('오라스 친이 텐파이 유국으로 1위 → awaitingAgariyame', () => {
    const last = allLast()
    const match = nextRound(endWith(last, exhaustive([last.dealer]), { scores: dealerLeads(last.dealer) }))
    expect(match.awaitingAgariyame).toBe(true)
  })

  test('그만두면 종료, 계속하면 같은 친으로 다음 국', () => {
    const last = allLast()
    const waiting = nextRound(endWith(last, win([last.dealer], null), { scores: dealerLeads(last.dealer) }))
    const ended = chooseAgariyame(waiting, true)
    expect(ended.finished).toBe(true)
    expect(ended.awaitingAgariyame).toBe(false)
    const continued = chooseAgariyame(waiting, false)
    expect(continued.finished).toBe(false)
    expect(continued.awaitingAgariyame).toBe(false)
    expect(continued.dealer).toBe(last.dealer)
    expect(continued.round.phase).toBe('awaitDiscard')
    expect(continued.round.honba).toBe(1)
  })

  test('친이 1위가 아니면 묻지 않고 연장', () => {
    const last = allLast()
    const scores = dealerLeads(next(last.dealer))
    const match = nextRound(endWith(last, win([last.dealer], null), { scores }))
    expect(match.awaitingAgariyame).toBe(false)
    expect(match.finished).toBe(false)
    expect(match.dealer).toBe(last.dealer)
  })

  test('동점 1위는 처음 친에 가까운 자리가 1위다', () => {
    const last = allLast()
    // 오라스 친은 처음 친의 바로 앞자리라 동점이면 언제나 뒤로 밀린다.
    const scores = { 0: 25000, 1: 25000, 2: 25000, 3: 25000 }
    const match = nextRound(endWith(last, win([last.dealer], null), { scores }))
    expect(match.awaitingAgariyame).toBe(false)
  })

  test('오라스가 아니거나 도중유국이면 묻지 않는다', () => {
    const start = matchOf('south')
    const early = nextRound(endWith(start, win([start.dealer], null), { scores: dealerLeads(start.dealer) }))
    expect(early.awaitingAgariyame).toBe(false)
    const last = allLast()
    const aborted = nextRound(endWith(last, ABORTIVE, { scores: dealerLeads(last.dealer) }))
    expect(aborted.awaitingAgariyame).toBe(false)
    expect(aborted.finished).toBe(false)
  })

  test('기다리는 중이 아니면 고를 수 없다', () => {
    expect(() => chooseAgariyame(matchOf('south'), true)).toThrow()
  })
})

describe('previewNextRound — 국 결과 창이 미리 알아야 하는 것', () => {
  const allLast = (): MatchState => advance(matchOf('south'), 7)

  function expectPreviewMatches(ended: MatchState): void {
    const next = nextRound(ended)
    expect(previewNextRound(ended)).toEqual({ finished: next.finished, awaitingAgariyame: next.awaitingAgariyame })
  }

  test('오라스 종료(자식 화료)는 대국이 끝난다고 미리 알린다', () => {
    const last = allLast()
    const ended = endWith(last, win([next(last.dealer)], last.dealer))
    expect(previewNextRound(ended)).toEqual({ finished: true, awaitingAgariyame: false })
    expectPreviewMatches(ended)
  })

  test('들통 종료도 미리 알린다', () => {
    const ended = endWith(matchOf('south'), exhaustive([]), { scores: { 0: -100, 1: 40000, 2: 30100, 3: 30000 } })
    expect(previewNextRound(ended).finished).toBe(true)
    expectPreviewMatches(ended)
  })

  test('화료중지 선택을 기다리게 되는지 미리 알린다', () => {
    const last = allLast()
    const ended = endWith(last, win([last.dealer], null), { scores: dealerLeads(last.dealer) })
    expect(previewNextRound(ended)).toEqual({ finished: false, awaitingAgariyame: true })
    expectPreviewMatches(ended)
  })

  test('평범한 국 뒤에는 둘 다 아니다', () => {
    const ended = endWith(matchOf('south'), win([1], 2))
    expect(previewNextRound(ended)).toEqual({ finished: false, awaitingAgariyame: false })
    expectPreviewMatches(ended)
  })

  test('미리 보기는 대국 상태를 바꾸지 않고, 끝나지 않은 국에서는 nextRound 처럼 던진다', () => {
    const ended = endWith(matchOf('south'), win([1], 2))
    const copy = structuredClone(ended)
    previewNextRound(ended)
    expect(ended).toEqual(copy)
    expect(() => previewNextRound(matchOf('south'))).toThrow()
  })
})

describe('finalStandings', () => {
  function standingsOf(scores: Record<Seat, number>, startDealer: Seat, riichiSticks = 0) {
    return finalStandings({ ...matchOf('south'), scores, startDealer, riichiSticks })
  }

  test('1위 오카 +20, 우마 +20/+10/−10/−20, 결과 합은 0', () => {
    const standings = standingsOf({ 0: 10000, 1: 40000, 2: 20000, 3: 30000 }, 0)
    expect(standings).toEqual([
      { seat: 1, rank: 1, points: 40000, result: 50 },
      { seat: 3, rank: 2, points: 30000, result: 10 },
      { seat: 2, rank: 3, points: 20000, result: -20 },
      { seat: 0, rank: 4, points: 10000, result: -40 },
    ])
  })

  test('동점은 처음 친부터 차례로 센 자리가 앞선다', () => {
    const standings = standingsOf(EVEN, 2)
    expect(standings.map((standing) => standing.seat)).toEqual([2, 3, 0, 1])
  })

  test('남은 공탁은 1위 점수에 더하고, 100점 단위 끝수도 그대로 0.1 단위로 낸다', () => {
    const standings = standingsOf({ 0: 25300, 1: 31700, 2: 24000, 3: 17000 }, 0, 2)
    expect(standings).toEqual([
      { seat: 1, rank: 1, points: 33700, result: 43.7 },
      { seat: 0, rank: 2, points: 25300, result: 5.3 },
      { seat: 2, rank: 3, points: 24000, result: -16 },
      { seat: 3, rank: 4, points: 17000, result: -33 },
    ])
    expect(standings.reduce((sum, standing) => sum + standing.points, 0)).toBe(100000)
  })
})
