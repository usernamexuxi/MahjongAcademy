import { STANDARD_RULES, type RuleSet } from '../../../engine/rules/ruleset'

/** 홈에서 고르는 대국 설정. 규칙은 이 세 값만 바꿀 수 있고 나머지는 STANDARD_RULES 그대로다. */
export interface MatchOptions {
  length: RuleSet['length']
  redFives: 0 | 3
  kuitan: boolean
  seed: number
}

export function toRuleSet(options: MatchOptions): RuleSet {
  return { ...STANDARD_RULES, length: options.length, redFives: options.redFives, kuitan: options.kuitan }
}
