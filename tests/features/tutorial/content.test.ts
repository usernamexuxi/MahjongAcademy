import { describe, expect, test } from 'vitest'
import { isChiitoi, isKokushi } from '../../../src/engine/hand/decompose'
import { toCounts } from '../../../src/engine/hand/counts'
import { parseKinds } from '../../../src/engine/tiles/notation'
import { isYaochu } from '../../../src/engine/tiles/tile'
import { LESSONS } from '../../../src/features/tutorial/content/lessons'
import type { Example, LessonPage, Question } from '../../../src/features/tutorial/content/types'
import {
  blockKinds,
  completeDecomposition,
  setClaimOf,
  setsInHand,
  waitsOf,
  winTypeOf,
} from '../../../src/features/tutorial/model/judge'

// 설계 §8: 튜토리얼 정답 조건은 콘텐츠에 「주장」으로 적고, 여기서 모두 엔진에 넣어 주장과 같은지 본다.
// 개수를 박지 않고 콘텐츠에 있는 것을 전부 돈다 — 레슨이 늘면 시험도 따라 는다.

const kinds = (notation: string) => parseKinds(notation)
const sortedKinds = (notation: string) => [...kinds(notation)].sort((a, b) => a - b)
const pages: LessonPage[] = LESSONS.flatMap((lesson) => [...lesson.pages])
const questions = pages.filter((page): page is Question => page.kind !== 'explain')
const examples = pages.flatMap((page): Example[] => (page.kind === 'explain' && page.example ? [page.example] : []))
const chiitoiOrKokushi = (notation: string) => {
  const counts = toCounts(kinds(notation))
  return isChiitoi(counts) || isKokushi(counts)
}

describe('튜토리얼 콘텐츠 구조', () => {
  test('레슨 id 와 레슨 안 장 id 는 겹치지 않는다(화면 key 로 쓴다)', () => {
    expect(new Set(LESSONS.map((lesson) => lesson.id)).size).toBe(LESSONS.length)
    for (const lesson of LESSONS) expect(new Set(lesson.pages.map((page) => page.id)).size).toBe(lesson.pages.length)
  })

  test('모든 레슨은 설명 장과 문제를 하나 이상 갖는다', () => {
    for (const lesson of LESSONS) {
      expect(lesson.pages.some((page) => page.kind === 'explain')).toBe(true)
      expect(lesson.pages.some((page) => page.kind !== 'explain')).toBe(true)
    }
  })
})

describe('설명 장의 예시 패 주장', () => {
  test.each(examples)('$tiles', (example) => {
    const claim = example.claim
    if (claim.type === 'tiles') expect(kinds(example.tiles).length).toBeGreaterThan(0)
    if (claim.type === 'set') expect(setClaimOf(kinds(example.tiles))).toBe(claim.set)
    if (claim.type === 'complete') {
      expect(completeDecomposition(example.tiles)).not.toBeNull()
      expect(chiitoiOrKokushi(example.tiles)).toBe(false)
    }
    if (claim.type === 'waits') expect(waitsOf(example.tiles)).toEqual(sortedKinds(claim.waits))
  })
})

describe('문제의 정답 주장', () => {
  test.each(questions)('$kind $id', (question) => {
    switch (question.kind) {
      case 'nameTile': {
        const choices = kinds(question.choices)
        expect(kinds(question.tile)).toHaveLength(1)
        expect(choices).toContain(kinds(question.tile)[0])
        expect(new Set(choices).size).toBe(choices.length)
        return
      }
      case 'pickSet': {
        const found = setsInHand(question.hand).map((block) => blockKinds(block).join(','))
        expect(found).toEqual(question.claimSets.map((set) => sortedKinds(set).join(',')))
        return
      }
      case 'complete':
        // 표준형만 가르치므로 치또이쯔·국사무쌍으로 완성되는 손은 문제로 쓰지 않는다.
        expect(chiitoiOrKokushi(question.hand)).toBe(false)
        expect(completeDecomposition(question.hand) !== null).toBe(question.claimComplete)
        expect(question.claimComplete || question.why !== undefined).toBe(true)
        return
      case 'waits': {
        const waits = waitsOf(question.hand)
        expect(waits).toEqual(sortedKinds(question.claimWaits))
        for (const wait of waits) expect(kinds(question.choices)).toContain(wait)
        // 보기 패는 kind 를 화면 key 로 쓰므로 겹치면 안 된다.
        expect(new Set(kinds(question.choices)).size).toBe(kinds(question.choices).length)
        return
      }
      case 'winType': {
        const full = question.hand + question.winTile
        expect(winTypeOf(question.source)).toBe(question.claim)
        expect(waitsOf(question.hand)).toContain(kinds(question.winTile)[0])
        expect(completeDecomposition(full)).not.toBeNull()
        expect(kinds(full).some(isYaochu)).toBe(false)
      }
    }
  })
})
