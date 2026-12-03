import { describe, expect, test } from 'vitest'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { basePoints, YAKUMAN_BASE } from '../../../src/engine/scoring/points'
import { buildScoreQuiz, quizForWin, type QuizHand } from '../../../src/features/result/model/scoreQuiz'
import { explainWin } from '../../../src/features/result/model/winExplanation'
import { act, ITTSU_WAIT_14P, NO_RED_RULES, NOTEN_B, NOTEN_C, NOTEN_D, startRound } from '../../engine/game/roundHelpers'

const FU_STEPS = [20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110]

function hand(han: number, fu: number, who: Pick<QuizHand, 'isDealer' | 'isTsumo'>): QuizHand {
  const points = basePoints(han, fu, STANDARD_RULES)
  return { han, fu, limit: points.limit, yakumanCount: points.limit === 'yakuman' ? 1 : 0, base: points.base, ...who, rules: STANDARD_RULES }
}

const CHILD_RON = { isDealer: false, isTsumo: false }

function expectWellFormed(quiz: { answer: number; options: number[] }): void {
  expect(quiz.options).toHaveLength(4)
  expect(new Set(quiz.options).size).toBe(4)
  expect(quiz.options).toContain(quiz.answer)
  expect([...quiz.options].sort((a, b) => a - b)).toEqual(quiz.options)
  for (const option of quiz.options) expect(option % 100).toBe(0)
}

describe('buildScoreQuiz — 점수 맞혀 보기 보기', () => {
  test('자 론 2판 40부는 2600점이 정답이고, 근처 판·부의 점수가 오답으로 붙는다', () => {
    const quiz = buildScoreQuiz(hand(2, 40, CHILD_RON))
    expect(quiz.answer).toBe(2600)
    expectWellFormed(quiz)
    // 1~3판·30~50부 근처라 정답과 크게 동떨어진 점수(만관 이상)는 나오지 않는다.
    for (const option of quiz.options) expect(option).toBeLessThan(8000)
  })

  test('친 쯔모 1판 30부는 500 올(1500점)이 정답이다', () => {
    const quiz = buildScoreQuiz(hand(1, 30, { isDealer: true, isTsumo: true }))
    expect(quiz.answer).toBe(1500)
    expectWellFormed(quiz)
  })

  test('자 쯔모 3판 30부는 1000·2000(4000점)이 정답이다', () => {
    const quiz = buildScoreQuiz(hand(3, 30, { isDealer: false, isTsumo: true }))
    expect(quiz.answer).toBe(4000)
    expectWellFormed(quiz)
  })

  test('만관(5판)도 오답이 서로 다르고 근처 단계(하네만·3~4판)에서 나온다', () => {
    const quiz = buildScoreQuiz(hand(5, 30, CHILD_RON))
    expect(quiz.answer).toBe(8000)
    expectWellFormed(quiz)
    expect(quiz.options).toContain(12000)
    for (const option of quiz.options) expect(option).toBeLessThanOrEqual(16000)
  })

  test('부 때문에 만관이 된 4판 40부도 8000점 보기가 하나뿐이다', () => {
    const quiz = buildScoreQuiz(hand(4, 40, CHILD_RON))
    expect(quiz.answer).toBe(8000)
    expectWellFormed(quiz)
  })

  test('역만은 더블 역만·삼배만·배만 같은 한도 단계가 오답이다', () => {
    const quiz = buildScoreQuiz({ han: 0, fu: 30, limit: 'yakuman', yakumanCount: 1, base: YAKUMAN_BASE, ...CHILD_RON, rules: STANDARD_RULES })
    expect(quiz.answer).toBe(32000)
    expectWellFormed(quiz)
    expect(quiz.options).toEqual([16000, 24000, 32000, 64000])
  })

  test('같은 손이면 늘 같은 보기다', () => {
    expect(buildScoreQuiz(hand(3, 40, CHILD_RON))).toEqual(buildScoreQuiz(hand(3, 40, CHILD_RON)))
  })

  test('판 1~13·부 20~110·친/자·쯔모/론 어느 조합이든 보기 4개가 서로 다르고 정답을 담는다', () => {
    for (let han = 1; han <= 13; han += 1) {
      for (const fu of FU_STEPS) {
        for (const isDealer of [false, true]) {
          for (const isTsumo of [false, true]) expectWellFormed(buildScoreQuiz(hand(han, fu, { isDealer, isTsumo })))
        }
      }
    }
  })
})

describe('quizForWin — 실제 화료 기록에서', () => {
  test('정답은 결과 창 풀이의 화료 점수(본장·공탁 제외)와 같다', () => {
    const start = startRound({ hands: { 0: ITTSU_WAIT_14P, 1: NOTEN_B, 2: NOTEN_C, 3: NOTEN_D }, draws: '1p', rules: NO_RED_RULES })
    const ended = act(start, { seat: 0, type: 'tsumo' })
    if (ended.result?.type !== 'win') throw new Error('화료로 끝나지 않았습니다')
    const win = ended.result.wins[0]
    if (win === undefined) throw new Error('화료자가 없습니다')
    const quiz = quizForWin(win, ended.dealer, NO_RED_RULES)
    expect(quiz.answer).toBe(explainWin(win, ended.dealer, ended.result.deltas[0]).handValue)
    expectWellFormed(quiz)
  })
})
