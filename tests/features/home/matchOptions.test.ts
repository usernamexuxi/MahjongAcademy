import { describe, expect, test } from 'vitest'
import { STANDARD_RULES } from '../../../src/engine/rules/ruleset'
import { toRuleSet } from '../../../src/features/home'

describe('toRuleSet', () => {
  test('대국 길이·빨간 5·쿠이탕 세 값만 덮어쓰고 나머지는 표준 규칙 그대로다', () => {
    const rules = toRuleSet({ length: 'east', redFives: 0, kuitan: false, seed: 1 })
    expect(rules).toEqual({ ...STANDARD_RULES, length: 'east', redFives: 0, kuitan: false })
    expect(rules.length).not.toBe(STANDARD_RULES.length)
    expect(rules.redFives).not.toBe(STANDARD_RULES.redFives)
    expect(rules.kuitan).not.toBe(STANDARD_RULES.kuitan)
  })
})
