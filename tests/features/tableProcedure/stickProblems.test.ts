import { describe, expect, test } from 'vitest'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { createRng } from '../../../src/engine/tiles/rng'
import { canPayExactly, STARTING_STICKS, sticksTotal } from '../../../src/features/tableProcedure/model/sticks'
import { randomStickProblem, winProblem, type WinSpec } from '../../../src/features/tableProcedure/model/stickProblems'

const CHILD_RON: WinSpec = { dealerWin: false, tsumo: false, han: 3, fu: 30, honba: 0, payerIsDealer: false }

describe('처음 점봉', () => {
  test('합이 표준 규칙의 시작 점수와 같다', () => {
    expect(sticksTotal(STARTING_STICKS)).toBe(STANDARD_RULES.startPoints)
  })
})

// 점수표(책 부록)의 값으로 엔진 지불 계산을 검산한다.
describe('winProblem — 점수표 검산', () => {
  test.each([
    ['자 3판 30부 론', CHILD_RON, 3900, { kind: 'ron', points: 3900 }],
    ['친 3판 30부 론', { ...CHILD_RON, dealerWin: true }, 5800, { kind: 'ron', points: 5800 }],
    ['자 만관 론', { ...CHILD_RON, han: 5 }, 8000, { kind: 'ron', points: 8000 }],
    ['친 하네만 론', { ...CHILD_RON, han: 6, dealerWin: true }, 18000, { kind: 'ron', points: 18000 }],
    ['자 2판 30부 쯔모, 당신은 자', { ...CHILD_RON, han: 2, tsumo: true }, 500, { kind: 'childTsumo', child: 500, dealer: 1000 }],
    ['자 2판 30부 쯔모, 당신은 친', { ...CHILD_RON, han: 2, tsumo: true, payerIsDealer: true }, 1000, { kind: 'childTsumo', child: 500, dealer: 1000 }],
    ['친 2판 30부 쯔모', { ...CHILD_RON, han: 2, tsumo: true, dealerWin: true }, 1000, { kind: 'dealerTsumo', each: 1000 }],
    ['자 3판 30부 론 1본장', { ...CHILD_RON, honba: 1 }, 4200, { kind: 'ron', points: 3900 }],
    ['자 2판 30부 쯔모 2본장, 당신은 자', { ...CHILD_RON, han: 2, tsumo: true, honba: 2 }, 700, { kind: 'childTsumo', child: 500, dealer: 1000 }],
  ] as const)('%s', (_name, spec, amount, announcement) => {
    const problem = winProblem(spec)
    expect(problem.kind).toBe('win')
    expect(problem.amount).toBe(amount)
    if (problem.kind === 'win') expect(problem.announcement).toEqual(announcement)
  })

  test('친이 쯔모하면 당신은 늘 자다', () => {
    const problem = winProblem({ ...CHILD_RON, tsumo: true, dealerWin: true, payerIsDealer: true })
    expect(problem.kind === 'win' && problem.spec.payerIsDealer).toBe(false)
  })
})

describe('randomStickProblem', () => {
  test('어느 시드든 처음 점봉으로 거스름 없이 낼 수 있는 문제만 낸다', () => {
    for (let seed = 0; seed < 500; seed++) {
      const problem = randomStickProblem(createRng(seed))
      expect(problem.amount % 100).toBe(0)
      expect(canPayExactly(problem.amount, STARTING_STICKS)).toBe(true)
    }
  })

  test('리치 공탁과 화료 문제가 모두 나온다', () => {
    const kinds = new Set(Array.from({ length: 200 }, (_, seed) => randomStickProblem(createRng(seed)).kind))
    expect(kinds).toEqual(new Set(['riichi', 'win']))
  })
})

describe('canPayExactly', () => {
  test('가진 점봉으로 만들 수 없는 값은 거절한다(실패를 심어 검사기가 잡는지 본다)', () => {
    expect(canPayExactly(25000, STARTING_STICKS)).toBe(true)
    expect(canPayExactly(25100, STARTING_STICKS)).toBe(false)
    expect(canPayExactly(150, STARTING_STICKS)).toBe(false)
    expect(canPayExactly(600, { ...STARTING_STICKS, 100: 0 })).toBe(false)
  })
})
