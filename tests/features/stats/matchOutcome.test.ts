import { describe, expect, test } from 'vitest'
import type { Standing } from '../../../src/engine/game/match'
import { matchOutcome, roundOutcome } from '../../../src/features/stats/model/matchOutcome'
import { dealInToRiichi, tsumoAtStart } from '../review/scenarios'

describe('roundOutcome — 끝난 국에서 내가 한 일', () => {
  test('론당하면 방총, 화료·리치는 아님', () => {
    expect(roundOutcome(dealInToRiichi().end, 0)).toEqual({ won: false, winPoints: 0, dealtIn: true, riichi: false })
  })

  test('리치한 상대 쪽에서 보면 화료와 리치, 점수는 본장·공탁을 뺀 화료 점수', () => {
    const outcome = roundOutcome(dealInToRiichi().end, 1)
    expect(outcome).toMatchObject({ won: true, dealtIn: false, riichi: true })
    expect(outcome.winPoints).toBeGreaterThan(0)
    expect(outcome.winPoints % 100).toBe(0)
  })

  test('친 천화 쯔모는 역만 48000점', () => {
    expect(roundOutcome(tsumoAtStart().end, 0)).toEqual({ won: true, winPoints: 48000, dealtIn: false, riichi: false })
  })
})

describe('matchOutcome', () => {
  test('내 순위와 국마다의 결과를 모은다', () => {
    const standings: Standing[] = [
      { seat: 1, rank: 1, points: 40000, result: 50 },
      { seat: 0, rank: 2, points: 30000, result: 10 },
      { seat: 2, rank: 3, points: 20000, result: -20 },
      { seat: 3, rank: 4, points: 10000, result: -40 },
    ]
    const rounds = [tsumoAtStart().end, dealInToRiichi().end]
    expect(matchOutcome({ level: 'free', rounds, standings, seat: 0 })).toEqual({
      level: 'free',
      rank: 2,
      rounds: [roundOutcome(rounds[0]!, 0), roundOutcome(rounds[1]!, 0)],
    })
  })

  test('순위에 내 자리가 없으면 던진다(깨진 계약을 숨기지 않는다)', () => {
    expect(() => matchOutcome({ level: 1, rounds: [], standings: [], seat: 0 })).toThrow()
  })
})
