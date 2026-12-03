import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { LEVELS, LevelSelectScreen, levelMatchOptions } from '../../../src/features/levels'
import { ko } from '../../../src/shared/i18n/ko'

const noop = () => undefined
const count = (html: string, needle: string) => html.split(needle).length - 1

describe('단계 정의', () => {
  test('튜토리얼은 1단계에만 있고, 모든 단계에 대국이 있다', () => {
    expect(LEVELS.map((level) => level.tutorial)).toEqual([1, null, null, null, null, null])
    expect(LEVELS.every((level) => level.match !== null)).toBe(true)
  })

  test('대국 길이는 1~3단계 1국, 4단계 동풍전, 5·6단계 반장전이고 빨간 5·쿠이탕은 표준이다', () => {
    const choices = LEVELS.flatMap((level) => (level.match === null ? [] : [level.match]))
    expect(choices.map((choice) => choice.length)).toEqual(['single', 'single', 'single', 'east', 'south', 'south'])
    for (const choice of choices) {
      expect(choice.redFives).toBe(STANDARD_RULES.redFives)
      expect(choice.kuitan).toBe(STANDARD_RULES.kuitan)
    }
  })

  test('AI 는 1·2단계 약함, 3단계 보통, 4단계 강함, 5단계 최강, 6단계 사람다운 AI 이고 설명은 1·2단계만 켠다', () => {
    const choices = LEVELS.flatMap((level) => (level.match === null ? [] : [level.match]))
    expect(choices.map((choice) => choice.aiLevel)).toEqual(['weak', 'weak', 'normal', 'strong', 'strongest', 'human'])
    expect(choices.map((choice) => choice.teach)).toEqual([true, true, false, false, false, false])
  })

  test('힌트(요청할 때 추천 버림패·화료하면 점수 맞혀 보기)는 3단계 대국에만 켠다', () => {
    const choices = LEVELS.flatMap((level) => (level.match === null ? [] : [level.match]))
    expect(choices.map((choice) => choice.hints)).toEqual([false, false, true, false, false, false])
  })

  test('위험패 표시는 4단계 대국에만 켠다', () => {
    const choices = LEVELS.flatMap((level) => (level.match === null ? [] : [level.match]))
    expect(choices.map((choice) => choice.showDanger)).toEqual([false, false, false, true, false, false])
  })

  test('levelMatchOptions 는 단계 설정에 정수 시드를 붙인다', () => {
    const choice = LEVELS[3]?.match
    if (choice === null || choice === undefined) throw new Error('4단계가 대국 단계가 아닙니다')
    const options = levelMatchOptions(choice)
    expect(options).toMatchObject(choice)
    expect(Number.isInteger(options.seed)).toBe(true)
  })
})

describe('LevelSelectScreen', () => {
  const html = renderToStaticMarkup(<LevelSelectScreen onTutorial={noop} onDrills={noop} onProcedure={noop} onMatch={noop} onFreeMatch={noop} onStats={noop} />)

  test('여섯 단계의 이름·배우는 것·해 보는 것을 모두 보여 준다', () => {
    for (const level of LEVELS) {
      const text = ko.levels.items[level.id]
      for (const part of [text.name, text.learn, text.practice]) expect(html).toContain(part)
    }
  })

  test('튜토리얼이 있는 단계엔 튜토리얼 버튼, 대국이 있는 단계엔 대국 버튼, 아래에 자유 대국 버튼', () => {
    expect(count(html, `>${ko.levels.startTutorial}<`)).toBe(LEVELS.filter((level) => level.tutorial !== null).length)
    const matchButtons = count(html, `>${ko.levels.startMatch}<`) + count(html, `>${ko.levels.practiceMatch}<`)
    expect(matchButtons).toBe(LEVELS.filter((level) => level.match !== null).length)
    expect(html).toContain(`>${ko.levels.freeMatch}<`)
    expect(html).toContain(`>${ko.stats.open}<`)
  })

  test('2단계는 설명을 들으면서 두는 대국이라고 적는다', () => {
    expect(html).toContain(ko.levels.items[2].practice)
    expect(ko.levels.items[2].practice).toContain('설명을 들으면서')
  })

  test('1단계 카드의 대국 버튼은 「연습 대국」이다', () => {
    expect(count(html, `>${ko.levels.practiceMatch}<`)).toBe(1)
  })

  test('아직 없는 도움 기능(코치)을 내세우지 않는다', () => {
    for (const word of ['코치']) expect(html).not.toContain(word)
  })

  test('테이블 진행 버튼은 6단계에만 있고, 6단계 대국만 시간 제한이 걸린다', () => {
    expect(LEVELS.filter((level) => level.procedure).map((level) => level.id)).toEqual([6])
    expect(count(html, `>${ko.practice.open}<`)).toBe(1)
    expect(LEVELS.filter((level) => (level.match?.timeLimit ?? 0) > 0).map((level) => level.id)).toEqual([6])
    expect(ko.levels.items[6].practice).toContain('시간 제한')
    expect(ko.levels.items[6].practice).toContain('사람다운 AI')
    expect(ko.levels.items[6].practice).toContain('테이블 진행')
  })

  test('문제집은 단계마다 그 단계 것만 연다 — 3단계는 손 만들기·점수·역 사전, 4단계는 위험패만', () => {
    const drillsOf = (id: number) => LEVELS.find((level) => level.id === id)?.drills
    expect(LEVELS.filter((level) => level.drills.length > 0).map((level) => level.id)).toEqual([3, 4])
    expect(drillsOf(3)).toEqual(['efficiency', 'scoring', 'yaku'])
    expect(drillsOf(4)).toEqual(['danger'])
    expect(count(html, `>${ko.drills.levelButton}<`)).toBe(1)
    expect(count(html, `>${ko.drills.singleLevelButton.danger}<`)).toBe(1)
    expect(ko.levels.items[4].practice).toContain('위험패 문제집')
  })

  test('4·5단계 카드는 상대 AI 강도를 적고, 4단계는 위험도 표시를 알린다', () => {
    expect(ko.levels.items[4].practice).toContain('강한 AI')
    expect(ko.levels.items[4].practice).toContain('위험도')
    expect(ko.levels.items[5].practice).toContain('최강 AI')
  })
})
