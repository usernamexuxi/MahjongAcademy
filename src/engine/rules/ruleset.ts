export interface RuleSet {
  length: 'single' | 'east' | 'south'
  redFives: 0 | 3
  kuitan: boolean
  startPoints: 25000
  returnPoints: 30000
  uma: readonly [20, 10, -10, -20]
  honbaPoints: 300
  riichiStick: 1000
  notenPenalty: 3000
  tripleRonAbort: true
  kiriageMangan: false
  kazoeYakuman: true
  multipleYakuman: true
  nagashiMangan: true
  tobi: true
  agariyame: true
  doubleWindPairFu: 4
}

export const STANDARD_RULES: RuleSet = {
  length: 'south',
  redFives: 3,
  kuitan: true,
  startPoints: 25000,
  returnPoints: 30000,
  uma: [20, 10, -10, -20],
  honbaPoints: 300,
  riichiStick: 1000,
  notenPenalty: 3000,
  tripleRonAbort: true,
  kiriageMangan: false,
  kazoeYakuman: true,
  multipleYakuman: true,
  nagashiMangan: true,
  tobi: true,
  agariyame: true,
  doubleWindPairFu: 4,
}
