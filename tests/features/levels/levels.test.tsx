import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { LEVELS, LevelSelectScreen, levelMatchOptions } from '../../../src/features/levels'
import { ko } from '../../../src/shared/i18n/ko'

const noop = () => undefined

describe('단계 정의', () => {
  test('1단계는 튜토리얼, 나머지는 대국이다', () => {
    expect(LEVELS.map((level) => level.play.kind)).toEqual(['tutorial', 'match', 'match', 'match', 'match', 'match'])
  })

  test('대국 단계의 길이는 2·3단계 1국, 4단계 동풍전, 5·6단계 반장전이고 빨간 5·쿠이탕은 표준이다', () => {
    const lengths = LEVELS.flatMap((level) => (level.play.kind === 'match' ? [level.play.choice.length] : []))
    expect(lengths).toEqual(['single', 'single', 'east', 'south', 'south'])
    for (const level of LEVELS) {
      if (level.play.kind !== 'match') continue
      expect(level.play.choice.redFives).toBe(STANDARD_RULES.redFives)
      expect(level.play.choice.kuitan).toBe(STANDARD_RULES.kuitan)
    }
  })

  test('levelMatchOptions 는 단계 설정에 정수 시드를 붙인다', () => {
    const level = LEVELS[3]
    if (level?.play.kind !== 'match') throw new Error('4단계가 대국 단계가 아닙니다')
    const options = levelMatchOptions(level.play.choice)
    expect(options).toMatchObject(level.play.choice)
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

  test('1단계는 튜토리얼 버튼, 2~6단계는 대국 버튼, 아래에 자유 대국 버튼', () => {
    expect(html.split(`>${ko.levels.startTutorial}<`).length - 1).toBe(1)
    expect(html.split(`>${ko.levels.startMatch}<`).length - 1).toBe(LEVELS.length - 1)
    expect(html).toContain(`>${ko.levels.freeMatch}<`)
  })

  test('아직 없는 도움 기능(코치·AI 강도·시간 제한)을 내세우지 않는다', () => {
    for (const word of ['코치', '약한 AI', '강한 AI', '시간 제한', '문제집']) expect(html).not.toContain(word)
  })
})
