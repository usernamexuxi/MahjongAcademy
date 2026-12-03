import { describe, expect, test } from 'vitest'
import { startMatch, type MatchState } from '../../../src/engine/game/match'
import type { RoundResult, Seat } from '../../../src/engine/game/types'
import type { ScoreResult } from '../../../src/engine/scoring/evaluate'
import { finishedMatch, roundEndLayer, roundEndStep, stopOrContinue } from '../../../src/features/table/model/roundEnd'
import { NO_RED_RULES } from '../../engine/game/roundHelpers'

const ZERO: Record<Seat, 0> = { 0: 0, 1: 0, 2: 0, 3: 0 }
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

function dealerWins(dealer: Seat): RoundResult {
  return { type: 'win', wins: [{ seat: dealer, from: null, score: ANY_SCORE, uraIndicators: [], liable: null }], deltas: ZERO }
}

/** 동풍전 동4국(오라스)을 친 화료로 끝낸 상태. leader 가 1위다. */
function allLastEnded(dealer: Seat, leader: Seat): MatchState {
  const base = startMatch({ ...NO_RED_RULES, length: 'east' }, 3)
  const scores: Record<Seat, number> = { 0: 24000, 1: 24000, 2: 24000, 3: 24000 }
  scores[leader] = 28000
  const round = { ...base.round, phase: 'ended' as const, result: dealerWins(dealer), scores }
  return { ...base, roundNumber: 4, dealer, round }
}

/** 동1국을 자식 화료로 끝낸 상태(대국은 이어진다). */
function firstRoundEnded(): MatchState {
  const base = startMatch({ ...NO_RED_RULES, length: 'east' }, 3)
  const child = ((base.dealer + 1) % 4) as Seat
  const result: RoundResult = {
    type: 'win',
    wins: [{ seat: child, from: base.dealer, score: ANY_SCORE, uraIndicators: [], liable: null }],
    deltas: ZERO,
  }
  return { ...base, round: { ...base.round, phase: 'ended', result } }
}

describe('roundEndStep — 국 결과 창이 처음부터 보여 줄 버튼', () => {
  test('대국이 이어지면 다음 국', () => {
    expect(roundEndStep(firstRoundEnded())).toBe('nextRound')
  })

  test('오라스 자식 화료처럼 이 국으로 대국이 끝나면 처음부터 최종 결과', () => {
    const childWon = allLastEnded(1, 2)
    const childResult: RoundResult = {
      type: 'win',
      wins: [{ seat: 2, from: 1, score: ANY_SCORE, uraIndicators: [], liable: null }],
      deltas: ZERO,
    }
    expect(roundEndStep({ ...childWon, round: { ...childWon.round, result: childResult } })).toBe('finished')
  })

  test('사람이 1위 친이면 처음부터 끝내기·계속을 묻는다', () => {
    expect(roundEndStep(allLastEnded(0, 0))).toBe('agariyame')
  })

  test('AI 가 1위 친이면 언제나 끝내므로 처음부터 최종 결과', () => {
    expect(roundEndStep(allLastEnded(1, 1))).toBe('finished')
  })

  test('이미 끝났거나 기다리는 중인 대국은 그 상태 그대로', () => {
    expect(roundEndStep({ ...firstRoundEnded(), finished: true })).toBe('finished')
    expect(roundEndStep({ ...firstRoundEnded(), awaitingAgariyame: true })).toBe('agariyame')
  })
})

describe('stopOrContinue · finishedMatch — 결과 창의 버튼이 대국을 넘기는 방법', () => {
  test('끝내기는 국을 넘기지 않은 상태에서 바로 대국을 끝낸다', () => {
    const ended = stopOrContinue(allLastEnded(0, 0), true)
    expect(ended.finished).toBe(true)
    expect(ended.history).toHaveLength(1)
  })

  test('계속은 같은 친으로 다음 국을 시작한다', () => {
    const continued = stopOrContinue(allLastEnded(0, 0), false)
    expect(continued.finished).toBe(false)
    expect(continued.dealer).toBe(0)
    expect(continued.round.phase).toBe('awaitDiscard')
  })

  test('최종 결과는 아직 넘기지 않은 마지막 국을 정산한 대국으로 낸다', () => {
    const finished = finishedMatch(allLastEnded(1, 1))
    expect(finished.finished).toBe(true)
    expect(finished.history).toHaveLength(1)
  })

  test('대국이 끝나지 않는 국에서 최종 결과를 부르면 던진다', () => {
    expect(() => finishedMatch(firstRoundEnded())).toThrow()
  })
})

describe('국이 끝난 뒤 위에 띄울 층', () => {
  const ended = allLastEnded(0, 1)

  test('복기를 여는 동안에는 결과 창을 그리지 않고 복기만 띄운다(결과 창이 복기를 덮지 않게)', () => {
    expect(roundEndLayer(ended, true)).toBe('review')
    expect(roundEndLayer(ended, false)).toBe('result')
  })

  test('국이 진행 중이면 아무것도 띄우지 않는다', () => {
    expect(roundEndLayer(startMatch({ ...NO_RED_RULES, length: 'east' }, 3), true)).toBe('none')
  })
})
