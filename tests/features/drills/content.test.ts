import { describe, expect, test } from 'vitest'
import { toCounts } from '../../../src/engine/hand/counts'
import { shanten } from '../../../src/engine/hand/shanten'
import { parseKinds } from '../../../src/engine/tiles/notation'
import { YAKU_REGISTRY } from '../../../src/engine/yaku/registry'
import { EFFICIENCY_PROBLEMS } from '../../../src/features/drills/content/efficiencyProblems'
import { SCORING_PROBLEMS } from '../../../src/features/drills/content/scoringProblems'
import { YAKU_EXAMPLES } from '../../../src/features/drills/content/yakuExamples'
import { analyzeDiscards } from '../../../src/features/drills/model/efficiency'
import { payoutOf } from '../../../src/features/drills/model/payout'
import { isDealer, sceneScore, sceneTiles } from '../../../src/features/drills/model/winScene'
import { ko } from '../../../src/shared/i18n/ko'

// 설계 §8: 고정 문제의 정답과 역 사전 예시는 「주장」으로 적고, 여기서 모두 엔진에 넣어 같은지 본다.
// 개수를 박지 않고 콘텐츠에 있는 것을 전부 돈다 — 문제가 늘면 시험도 따라 는다.

const sortedKinds = (notation: string) => [...parseKinds(notation)].sort((a, b) => a - b)
const ids = (items: readonly { id: string }[]) => items.map((item) => item.id)

describe('무엇을 버릴까 고정 문제', () => {
  test('id 가 겹치지 않는다(화면 key)', () => {
    expect(new Set(ids(EFFICIENCY_PROBLEMS)).size).toBe(EFFICIENCY_PROBLEMS.length)
  })

  test.each(EFFICIENCY_PROBLEMS)('$id: 14장이고 아직 화료하지 않은 손이다', ({ hand }) => {
    const counts = toCounts(parseKinds(hand))
    expect(parseKinds(hand)).toHaveLength(14)
    expect(counts.every((count) => count <= 4)).toBe(true)
    expect(shanten(counts, 0).min).toBeGreaterThanOrEqual(0)
  })

  test.each(EFFICIENCY_PROBLEMS)('$id: 주장한 정답이 엔진 정답(샹텐 최소 → 유효패 최대)과 같다', ({ hand, claimBest }) => {
    const { best, options } = analyzeDiscards(hand)
    expect(best).toEqual(sortedKinds(claimBest))
    // 무엇을 버려도 정답이면 문제가 아니다.
    expect(best.length).toBeLessThan(options.length)
  })
})

describe('점수 계산 고정 문제', () => {
  test('id 가 겹치지 않는다(화면 key)', () => {
    expect(new Set(ids(SCORING_PROBLEMS)).size).toBe(SCORING_PROBLEMS.length)
  })

  test.each(SCORING_PROBLEMS)('$id: 판·부·점수 주장이 엔진 결과와 같다', ({ scene, claim }) => {
    const score = sceneScore(scene)
    if (score === null) throw new Error('역이 없어 화료할 수 없는 장면입니다')
    expect({ han: score.han, fu: score.fu }).toEqual({ han: claim.han, fu: claim.fu })
    expect(payoutOf(score.base, { dealer: isDealer(scene), tsumo: scene.tsumo }).total).toBe(claim.points)
  })

  test.each(SCORING_PROBLEMS)('$id: 도라 표시패가 있고, 같은 패가 다섯 장 쓰이지 않는다', ({ scene }) => {
    expect(scene.doraIndicator).toBeDefined()
    expect(() => sceneTiles(scene)).not.toThrow()
  })
})

describe('역 사전', () => {
  const engineIds = YAKU_REGISTRY.map((def) => def.id)

  test('엔진이 아는 역마다 예시와 조건 설명이 있다', () => {
    for (const id of engineIds) {
      expect(YAKU_EXAMPLES[id]).toBeDefined()
      expect(ko.drills.yakuConditions[id].length).toBeGreaterThan(0)
    }
  })

  test.each(engineIds)('%s: 예시 손에 엔진이 그 역을 붙인다', (id) => {
    const score = sceneScore(YAKU_EXAMPLES[id])
    expect(score?.yaku.map((yaku) => yaku.id)).toContain(id)
  })

  test.each(engineIds)('%s: 예시 손에 같은 패가 다섯 장 쓰이지 않는다', (id) => {
    expect(() => sceneTiles(YAKU_EXAMPLES[id])).not.toThrow()
  })
})
