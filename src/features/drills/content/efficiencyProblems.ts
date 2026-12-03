import type { FixedEfficiencyProblem } from './types'

// 쉬운 것(혼자 떨어진 자패·끝패)에서 고민되는 것(겹친 모양 정리, 정답이 둘)으로 간다.
// 정답은 엔진이 다시 계산해 주장과 같은지 시험이 확인한다.
export const EFFICIENCY_PROBLEMS: readonly FixedEfficiencyProblem[] = [
  { id: 'lonelyHonor', hand: '234m567p345s1355p1z', claimBest: '1z' },
  { id: 'lonelyTerminal', hand: '1m345p456s789s2468m', claimBest: '1m' },
  { id: 'tenpaiByHonor', hand: '123m456p3345s789s5z', claimBest: '5z' },
  { id: 'twoAnswers', hand: '2345m678p34567s11z', claimBest: '25m' },
  { id: 'keepPairs', hand: '2233m567p3466s777z', claimBest: '23m' },
  { id: 'edgeAndHonor', hand: '123m456p2378s119m1z', claimBest: '9m1z' },
  { id: 'sameSuitTangle', hand: '123m45p789s11z5579s', claimBest: '9s' },
  { id: 'loneOnes', hand: '22m345p67p11z4556s1p', claimBest: '1p5s' },
  { id: 'nineAndHonor', hand: '34m345p56p678s77s9p1z', claimBest: '9p1z' },
  { id: 'kanchanOrPair', hand: '113m467p23478s5z55z', claimBest: '3m4p' },
]
