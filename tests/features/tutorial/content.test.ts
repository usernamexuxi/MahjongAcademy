import { describe, expect, test } from 'vitest'
import { isChiitoi, isKokushi } from '../../../src/engine/hand/decompose'
import { toCounts } from '../../../src/engine/hand/counts'
import { waits } from '../../../src/engine/hand/waits'
import { parseKinds } from '../../../src/engine/tiles/notation'
import { isYaochu } from '../../../src/engine/tiles/tile'
import { LESSON_SETS } from '../../../src/features/tutorial/content/lessonSets'
import type { Example, LessonPage, Question, WinCase, WinExample } from '../../../src/features/tutorial/content/types'
import { callVerdict } from '../../../src/features/tutorial/model/callJudge'
import { buttonFor } from '../../../src/features/tutorial/model/buttonJudge'
import { doraFor } from '../../../src/features/tutorial/model/doraJudge'
import { firstCall } from '../../../src/features/tutorial/model/priorityJudge'
import { canRon } from '../../../src/features/tutorial/model/furitenJudge'
import { handCountAt, nextTurnDirection } from '../../../src/features/tutorial/model/flowJudge'
import {
  blockKinds,
  completeDecomposition,
  setClaimOf,
  setsInHand,
  waitsOf,
  winTypeOf,
} from '../../../src/features/tutorial/model/judge'
import { basicYakuOf, evaluateCase, otherYakuOf } from '../../../src/features/tutorial/model/winJudge'

// 설계 §8: 튜토리얼 정답 조건은 콘텐츠에 「주장」으로 적고, 여기서 모두 엔진에 넣어 주장과 같은지 본다.
// 개수를 박지 않고 콘텐츠에 있는 것을 전부 돈다 — 레슨이 늘면 시험도 따라 는다.

const kinds = (notation: string) => parseKinds(notation)
const sortedKinds = (notation: string) => [...kinds(notation)].sort((a, b) => a - b)
const LESSONS = Object.values(LESSON_SETS).flat()
const pages: LessonPage[] = LESSONS.flatMap((lesson) => [...lesson.pages])
const questions = pages.filter((page): page is Question => page.kind !== 'explain')
const examples = pages.flatMap((page): Example[] => (page.kind === 'explain' && page.example ? [page.example] : []))
const winExamples = pages.flatMap((page): WinExample[] => (page.kind === 'explain' && page.win ? [page.win] : []))
const WIN_HAND_SIZE = 14
const MELD_SIZE = 3
const sorted = <T>(items: readonly T[]) => [...items].sort()

/** 화료 장면은 화료패가 대기패인 완성형이고, 기본 역 6개 밖의 역은 붙지 않는다(2단계는 6개만 가르친다). */
function expectValidScene(scene: WinCase) {
  const meldCount = scene.melds?.length ?? 0
  expect(waits(toCounts(kinds(scene.hand)), meldCount)).toContain(kinds(scene.winTile)[0])
  expect(kinds(scene.hand + scene.winTile)).toHaveLength(WIN_HAND_SIZE - MELD_SIZE * meldCount)
  for (const meld of scene.melds ?? []) expect(setClaimOf(kinds(meld.tiles))).toBe(meld.type === 'chi' ? 'shuntsu' : 'koutsu')
  expect(otherYakuOf(scene)).toEqual([])
}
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
    if (claim.type === 'dora') expect(doraFor(example.tiles)).toBe(kinds(claim.dora)[0])
  })
})

describe('설명 장의 화료 장면 주장', () => {
  test.each(winExamples)('$scene.hand $scene.winTile', (example) => {
    expectValidScene(example.scene)
    expect(sorted(basicYakuOf(example.scene))).toEqual(sorted(example.yaku))
    expect(evaluateCase(example.scene) === null).toBe(example.yaku.length === 0)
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
        const handWaits = waitsOf(question.hand)
        expect(handWaits).toEqual(sortedKinds(question.claimWaits))
        for (const wait of handWaits) expect(kinds(question.choices)).toContain(wait)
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
        return
      }
      case 'call':
        expect(callVerdict(question) === 'ok').toBe(question.claimCan)
        return
      case 'canWin':
        expectValidScene(question.win)
        expect(evaluateCase(question.win) !== null).toBe(question.claimCanWin)
        return
      case 'pickYaku':
        expectValidScene(question.win)
        expect(question.claimYaku.length).toBeGreaterThan(0)
        expect(sorted(basicYakuOf(question.win))).toEqual(sorted(question.claimYaku))
        return
      case 'furiten': {
        const ron: WinCase = { hand: question.hand, winTile: question.winTile, tsumo: false, riichi: false }
        // 역이 없어서 론을 못 하는 손이면 후리텐 문제가 아니게 되므로, 역이 있는 화료 장면이어야 한다.
        expectValidScene(ron)
        expect(evaluateCase(ron)).not.toBeNull()
        expect(canRon(question)).toBe(question.claimCanRon)
        return
      }
      case 'handCount':
        expect(handCountAt(question.moment)).toBe(question.claim)
        expect(question.choices).toContain(question.claim)
        expect(new Set(question.choices).size).toBe(question.choices.length)
        return
      case 'nextTurn':
        expect(nextTurnDirection()).toBe(question.claim)
        return
      case 'button':
        expect(buttonFor(question.scene)).toBe(question.claim)
        expect(question.choices).toContain(question.claim)
        expect(new Set(question.choices).size).toBe(question.choices.length)
        return
      case 'dora': {
        const choices = kinds(question.choices)
        expect(doraFor(question.indicator)).toBe(kinds(question.claim)[0])
        expect(choices).toContain(kinds(question.claim)[0])
        expect(new Set(choices).size).toBe(choices.length)
        return
      }
      case 'priority':
        expect(firstCall(question.choices)).toBe(question.claim)
        expect(new Set(question.choices).size).toBe(question.choices.length)
    }
  })
})
