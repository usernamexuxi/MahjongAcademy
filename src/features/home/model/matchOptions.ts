import { STANDARD_RULES, type RuleSet } from '../../../engine/rules/ruleset'

/** 상대 AI 강도. 약한 AI 는 초보 단계, 강한·최강 AI 는 4·5단계, 사람다운 AI(자리마다 성격)는 6단계 대국에서 쓴다. */
export type AiLevel = 'weak' | 'normal' | 'strong' | 'strongest' | 'human'

/** 대국 설정. 규칙은 길이·빨간 5·쿠이탕 세 값만 바꿀 수 있고 나머지는 STANDARD_RULES 그대로다. */
export interface MatchOptions {
  length: RuleSet['length']
  redFives: 0 | 3
  kuitan: boolean
  aiLevel: AiLevel
  /** 초보 단계 대국: 판 위에 「왜 화료 못 하나·이 버튼은 무엇인가」 설명을 띄운다. */
  teach: boolean
  /** 중급 단계 대국: 요청하면 그 차례의 추천 버림패를 보여 주고, 화료하면 결과 전에 점수를 맞혀 보게 한다. */
  hints: boolean
  /** 상급 단계 대국: 리치·울음 셋인 상대가 있으면 내 손패마다 위험도와 근거를 보여 준다. */
  showDanger: boolean
  /** 내 선언·타패 하나에 주는 초. 0 이면 제한 없음. 다 되면 넘기기·쯔모기리를 대신 한다. */
  timeLimit: number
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
  aiLevel: 'normal',
  teach: false,
  hints: false,
  showDanger: false,
  timeLimit: 0,
}

const SEED_RANGE = 2 ** 32

/** 시작 버튼을 누른 시점의 시드. 엔진 밖이라 Math.random 을 쓴다(엔진은 이 시드로만 섞는다). */
export function startOptions(choice: MatchChoice): MatchOptions {
  return { ...choice, seed: Math.floor(Math.random() * SEED_RANGE) }
}
