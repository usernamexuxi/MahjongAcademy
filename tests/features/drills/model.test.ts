import { describe, expect, test } from 'vitest'
import { toCounts } from '../../../src/engine/hand/counts'
import { shanten } from '../../../src/engine/hand/shanten'
import { parseKinds } from '../../../src/engine/tiles/notation'
import { analyzeDiscards } from '../../../src/features/drills/model/efficiency'
import { generateEfficiencyProblem } from '../../../src/features/drills/model/efficiencyGen'
import { payoutOf } from '../../../src/features/drills/model/payout'
import { CHOICE_COUNT, pointChoices } from '../../../src/features/drills/model/pointChoices'
import { notationOf } from '../../../src/features/drills/model/randomHand'
import { generateScoringProblem } from '../../../src/features/drills/model/scoringGen'
import { isDealer, sceneScore, sceneTiles } from '../../../src/features/drills/model/winScene'

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 1)

describe('analyzeDiscards', () => {
  test('혼자 떨어진 동을 버리면 텐파이, 유효패는 남은 장수까지 센다', () => {
    const { best, options } = analyzeDiscards('234m567p345s1355p1z')
    expect(best).toEqual(parseKinds('1z'))
    const top = options[0]
    expect(top?.shanten).toBe(0)
    // 13통 간짱 대기 2통: 손에 없으니 4장.
    expect(top?.ukeire).toEqual([{ kind: parseKinds('2p')[0], remaining: 4 }])
    expect(top?.count).toBe(4)
  })

  test('후보는 같은 패를 한 번만, 좋은 순서로 담는다', () => {
    const { options } = analyzeDiscards('2345m678p34567s11z')
    const kinds = options.map((option) => option.kind)
    expect(new Set(kinds).size).toBe(kinds.length)
    for (let i = 1; i < options.length; i++) {
      const [a, b] = [options[i - 1], options[i]]
      if (a === undefined || b === undefined) throw new Error('후보가 비었습니다')
      expect(a.shanten < b.shanten || (a.shanten === b.shanten && a.count >= b.count)).toBe(true)
    }
  })
})

describe('notationOf', () => {
  test('무늬별로 모아 오름차순 표기를 만든다', () => {
    expect(notationOf(parseKinds('5z9m1m11s2p'))).toBe('19m2p11s5z')
  })
})

describe('payoutOf', () => {
  test('자 쯔모 3판 30부(기본점 960): 친 2000, 자 1000씩, 합 4000', () => {
    expect(payoutOf(960, { dealer: false, tsumo: true })).toEqual({
      kind: 'childTsumo',
      total: 4000,
      fromDealer: 2000,
      fromEachChild: 1000,
    })
  })

  test('친 쯔모 만관: 자 4000씩, 합 12000 · 자 론 만관 8000', () => {
    expect(payoutOf(2000, { dealer: true, tsumo: true })).toEqual({ kind: 'dealerTsumo', total: 12000, fromEachChild: 4000 })
    expect(payoutOf(2000, { dealer: false, tsumo: false })).toEqual({ kind: 'ron', total: 8000, fromDiscarder: 8000 })
  })
})

describe('무작위 문제', () => {
  test.each(SEEDS)('무엇을 버릴까 시드 %i: 화료 전 14장, 정답이 일부 패뿐, 같은 시드면 같은 문제', (seed) => {
    const problem = generateEfficiencyProblem(seed)
    const counts = toCounts(parseKinds(problem.hand))
    expect(parseKinds(problem.hand)).toHaveLength(14)
    expect(counts.every((count) => count <= 4)).toBe(true)
    expect(shanten(counts, 0).min).toBeGreaterThanOrEqual(0)
    const { best, options } = analyzeDiscards(problem.hand)
    expect(best.length).toBeLessThan(options.length)
    expect(generateEfficiencyProblem(seed)).toEqual(problem)
  })

  test.each(SEEDS)('점수 계산 시드 %i: 역이 있는 화료 손, 보기 4개 중 정답 하나', (seed) => {
    const { scene } = generateScoringProblem(seed)
    expect(() => sceneTiles(scene)).not.toThrow()
    const score = sceneScore(scene)
    if (score === null) throw new Error('역 없는 손이 문제로 나왔습니다')
    const way = { dealer: isDealer(scene), tsumo: scene.tsumo }
    const choices = pointChoices(score, way)
    expect(new Set(choices).size).toBe(CHOICE_COUNT)
    expect(choices).toContain(payoutOf(score.base, way).total)
    expect(generateScoringProblem(seed)).toEqual({ id: `random-${seed}`, scene })
  })

  test('울음이 있는 손은 리치하지 않는다', () => {
    for (const seed of SEEDS) {
      const { scene } = generateScoringProblem(seed)
      if ((scene.melds ?? []).length > 0) expect(scene.riichi).toBeUndefined()
    }
  })
})
