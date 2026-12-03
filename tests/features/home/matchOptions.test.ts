import { describe, expect, test } from 'vitest'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { DEFAULT_CHOICE, toRuleSet } from '../../../src/features/home'

describe('toRuleSet', () => {
  test('대국 길이·빨간 5·쿠이탕 세 값만 덮어쓰고 나머지는 표준 규칙 그대로다', () => {
    const rules = toRuleSet({ length: 'east', redFives: 0, kuitan: false, aiLevel: 'weak', teach: true, hints: false, showDanger: false, timeLimit: 0, seed: 1 })
    expect(rules).toEqual({ ...STANDARD_RULES, length: 'east', redFives: 0, kuitan: false })
    expect(rules.length).not.toBe(STANDARD_RULES.length)
    expect(rules.redFives).not.toBe(STANDARD_RULES.redFives)
    expect(rules.kuitan).not.toBe(STANDARD_RULES.kuitan)
  })
})

describe('DEFAULT_CHOICE', () => {
  test('자유 대국 기본값은 보통 AI·설명 끔·힌트 끔이다', () => {
    expect(DEFAULT_CHOICE.aiLevel).toBe('normal')
    expect(DEFAULT_CHOICE.teach).toBe(false)
    expect(DEFAULT_CHOICE.hints).toBe(false)
  })
})

describe('위험패 표시', () => {
  test('자유 대국 기본값은 끔이다', () => {
    expect(DEFAULT_CHOICE.showDanger).toBe(false)
  })
})
