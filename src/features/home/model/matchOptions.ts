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

/** 홈에서 사람이 고르는 값. 시드는 고르지 않고 시작할 때 만든다. */
export type MatchChoice = Omit<MatchOptions, 'seed'>

export const DEFAULT_CHOICE: MatchChoice = {
  length: STANDARD_RULES.length,
  redFives: STANDARD_RULES.redFives,
  kuitan: STANDARD_RULES.kuitan,
}

const SEED_RANGE = 2 ** 32

/** 시작 버튼을 누른 시점의 시드. 엔진 밖이라 Math.random 을 쓴다(엔진은 이 시드로만 섞는다). */
export function startOptions(choice: MatchChoice): MatchOptions {
  return { ...choice, seed: Math.floor(Math.random() * SEED_RANGE) }
}
