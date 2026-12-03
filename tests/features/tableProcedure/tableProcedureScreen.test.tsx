import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { TableProcedureScreen } from '../../../src/features/tableProcedure'
import { winProblem } from '../../../src/features/tableProcedure/model/stickProblems'
import { paymentFeedback, stickProblemLines } from '../../../src/features/tableProcedure/ui/stickProblemText'
import { ko } from '../../../src/shared/i18n/ko'

describe('TableProcedureScreen 첫 화면', () => {
  const html = renderToStaticMarkup(<TableProcedureScreen onBack={() => undefined} />)

  test('네 단계를 실제 진행 순서대로 보여 준다', () => {
    const names = Object.values(ko.practice.steps).map((step) => step.name)
    const positions = names.map((name) => html.indexOf(name))
    expect(positions.every((position) => position >= 0)).toBe(true)
    expect([...positions].sort((a, b) => a - b)).toEqual(positions)
  })
})

describe('점봉 문제 문구', () => {
  test('자 쯔모에서 당신이 친이면 「당신은 친이에요」와 자·친 몫을 함께 말하고, 본장을 알린다', () => {
    const problem = winProblem({ dealerWin: false, tsumo: true, han: 2, fu: 30, honba: 1, payerIsDealer: true })
    const lines = stickProblemLines(problem)
    expect(lines[0]).toContain(ko.practice.sticks.payerDealer)
    expect(lines[1]).toBe(ko.practice.sticks.announceSplit(500, 1000))
    expect(lines[2]).toBe(ko.practice.sticks.honba(1))
    expect(problem.amount).toBe(1100)
  })

  test('만관 이상은 부를 적지 않는다', () => {
    const lines = stickProblemLines(winProblem({ dealerWin: true, tsumo: false, han: 6, fu: 30, honba: 0, payerIsDealer: false }))
    expect(lines[0]).toContain(ko.practice.sticks.hanOnly(6))
    expect(lines[0]).not.toContain('부')
  })

  test('낸 합이 맞는지·더 냈는지·덜 냈는지 말해 준다', () => {
    expect(paymentFeedback(3900, 3900)).toBe(ko.practice.sticks.paid(3900))
    expect(paymentFeedback(4000, 3900)).toBe(ko.practice.sticks.tooMuch(100))
    expect(paymentFeedback(3000, 3900)).toBe(ko.practice.sticks.tooLittle(900))
  })
})
