import { describe, expect, test } from 'vitest'
import { dangerAgainst, tierRank } from '../../../src/ai/danger'
import { toCounts } from '../../../src/engine/hand/counts'
import { parseKinds } from '../../../src/engine/tiles/notation'
import { DANGER_PROBLEMS } from '../../../src/features/drills/content/dangerProblems'
import type { DangerProblem } from '../../../src/features/drills/content/types'
import { analyzeDanger, dangerScene, RIICHI_SEAT } from '../../../src/features/drills/model/dangerDrill'
import { generateDangerProblem } from '../../../src/features/drills/model/dangerGen'

// 개수를 박지 않고 콘텐츠에 있는 것을 전부 돈다 — 문제가 늘면 시험도 따라 는다.
const sortedKinds = (notation: string) => [...new Set(parseKinds(notation))].sort((a, b) => a - b)
const allKinds = (problem: DangerProblem) =>
  parseKinds([problem.hand, problem.riichiPond, problem.passed ?? '', problem.doraIndicator].join(''))

function expectPlayable(problem: DangerProblem): void {
  expect(parseKinds(problem.hand)).toHaveLength(14)
  expect(toCounts(allKinds(problem)).every((count) => count <= 4)).toBe(true)
  expect(problem.riichiAt).toBeGreaterThanOrEqual(0)
  expect(problem.riichiAt).toBeLessThan(parseKinds(problem.riichiPond).length)
  const { safest, options } = analyzeDanger(dangerScene(problem))
  // 무엇을 버려도 같은 단계면 문제가 아니다.
  expect(safest.length).toBeLessThan(options.length)
}

describe('위험패 고정 문제', () => {
  test('id 가 겹치지 않는다(화면 key)', () => {
    expect(new Set(DANGER_PROBLEMS.map((problem) => problem.id)).size).toBe(DANGER_PROBLEMS.length)
  })

  test.each(DANGER_PROBLEMS)('$id: 14장 손·같은 패 넉 장 이하·리치 선언패가 버림패 안에 있다', (problem) => {
    expectPlayable(problem)
  })

  test.each(DANGER_PROBLEMS)('$id: 주장한 정답이 위험도 모델의 가장 안전한 단계와 같다', (problem) => {
    expect(analyzeDanger(dangerScene(problem)).safest.sort((a, b) => a - b)).toEqual(sortedKinds(problem.claimSafest))
  })
})

describe('위험패 풀이', () => {
  const problem = DANGER_PROBLEMS[0]
  if (problem === undefined) throw new Error('고정 문제가 없습니다')
  const scene = dangerScene(problem)

  test('대면이 리치했고 선언패가 표시되며, 리치 뒤 넘긴 패는 선언보다 뒤 순서다', () => {
    expect(scene.view.riichi[RIICHI_SEAT]).toBe('riichi')
    expect(scene.riichiPond.filter((entry) => entry.riichi)).toHaveLength(1)
    const passed = DANGER_PROBLEMS.find((candidate) => (candidate.passed ?? '') !== '')
    if (passed === undefined) throw new Error('리치 뒤 넘긴 패가 있는 문제가 없습니다')
    const passedScene = dangerScene(passed)
    const declared = passedScene.riichiPond.find((entry) => entry.riichi)?.order ?? Number.POSITIVE_INFINITY
    expect(passedScene.passed.every((entry) => entry.order > declared)).toBe(true)
  })

  test('후보마다 위험도 모델과 같은 단계·근거를 안전한 순서로 준다', () => {
    const { options } = analyzeDanger(scene)
    expect(options.map((option) => option.kind).sort((a, b) => a - b)).toEqual(sortedKinds(problem.hand))
    for (const option of options) {
      const danger = dangerAgainst(scene.view, RIICHI_SEAT, option.kind)
      expect(option).toEqual({ kind: option.kind, tier: danger.tier, reasons: danger.reasons })
    }
    const ranks = options.map((option) => tierRank(option.tier))
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
  })
})

describe('위험패 새 문제', () => {
  test('같은 시드면 같은 문제다', () => {
    expect(generateDangerProblem(7)).toEqual(generateDangerProblem(7))
  })

  test.each(Array.from({ length: 30 }, (_, index) => index + 1))('시드 %i: 풀 수 있는 문제가 나온다', (seed) => {
    expectPlayable(generateDangerProblem(seed))
  })
})
