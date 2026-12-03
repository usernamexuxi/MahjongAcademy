import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { LEVELS, LevelSelectScreen, levelMatchOptions } from '../../../src/features/levels'
import { ko } from '../../../src/shared/i18n/ko'

const noop = () => undefined

describe('단계 정의', () => {
  test('1단계는 튜토리얼만, 2단계는 튜토리얼과 대국, 3~6단계는 대국만', () => {
    expect(LEVELS.map((level) => level.tutorial)).toEqual([1, 2, null, null, null, null])
    expect(LEVELS.map((level) => level.match !== null)).toEqual([false, true, true, true, true, true])
  })

  test('대국 단계의 길이는 2·3단계 1국, 4단계 동풍전, 5·6단계 반장전이고 빨간 5·쿠이탕은 표준이다', () => {
    const choices = LEVELS.flatMap((level) => (level.match === null ? [] : [level.match]))
    expect(choices.map((choice) => choice.length)).toEqual(['single', 'single', 'east', 'south', 'south'])
    for (const choice of choices) {
      expect(choice.redFives).toBe(STANDARD_RULES.redFives)
      expect(choice.kuitan).toBe(STANDARD_RULES.kuitan)
    }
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
  const html = renderToStaticMarkup(<LevelSelectScreen onTutorial={noop} onMatch={noop} onFreeMatch={noop} />)

  test('여섯 단계의 이름·배우는 것·해 보는 것을 모두 보여 준다', () => {
    for (const level of LEVELS) {
      const text = ko.levels.items[level.id]
      for (const part of [text.name, text.learn, text.practice]) expect(html).toContain(part)
    }
  })

  test('튜토리얼이 있는 단계엔 튜토리얼 버튼, 대국이 있는 단계엔 대국 버튼, 아래에 자유 대국 버튼', () => {
    expect(html.split(`>${ko.levels.startTutorial}<`).length - 1).toBe(LEVELS.filter((level) => level.tutorial !== null).length)
    expect(html.split(`>${ko.levels.startMatch}<`).length - 1).toBe(LEVELS.filter((level) => level.match !== null).length)
    expect(html).toContain(`>${ko.levels.freeMatch}<`)
  })

  test('아직 없는 도움 기능(코치·AI 강도·시간 제한)을 내세우지 않는다', () => {
    for (const word of ['코치', '약한 AI', '강한 AI', '시간 제한', '문제집']) expect(html).not.toContain(word)
  })
})
