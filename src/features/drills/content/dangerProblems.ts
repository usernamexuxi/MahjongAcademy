import type { FixedDangerProblem } from './types'

// 현물 하나만 있는 쉬운 것에서, 근거끼리 견주는 것(스지·벽·자패 장수·도라)으로 간다.
// 정답은 위험도 모델이 다시 계산해 주장과 같은지 시험이 확인한다.
export const DANGER_PROBLEMS: readonly FixedDangerProblem[] = [
  { id: 'genbutsu', hand: '2234m456p3456s67s8p', riichiPond: '1z9m2p5z8p', riichiAt: 4, doraIndicator: '1s', claimSafest: '8p' },
  { id: 'passedAfterRiichi', hand: '234m567p23456s46m9s', riichiPond: '1z2z9p1m7s', riichiAt: 4, passed: '6z9s', doraIndicator: '1p', claimSafest: '9s' },
  { id: 'twoSafeTiles', hand: '345m345p2456s6z3m8p7m', riichiPond: '6z1z8p9s2m', riichiAt: 4, doraIndicator: '1m', claimSafest: '8p6z' },
  { id: 'suji', hand: '3345m4567p45688s2p', riichiPond: '9m1z7s2z1s', riichiAt: 4, doraIndicator: '9p', claimSafest: '4s' },
  { id: 'honorThreeSeen', hand: '345m456p236s78m2p66z', riichiPond: '1z1m9s2z', riichiAt: 3, doraIndicator: '6z', claimSafest: '6z' },
  { id: 'honorTwoSeen', hand: '2345m45667p3456s3z', riichiPond: '7z9m1p6z9s', riichiAt: 4, doraIndicator: '3z', claimSafest: '3z' },
  { id: 'kabe', hand: '3333s2s567p456m78m1z', riichiPond: '9m5z9s3z2p', riichiAt: 4, doraIndicator: '4p', claimSafest: '2s' },
  { id: 'terminalOverMiddle', hand: '23456m4556p678s1p8s', riichiPond: '4z3z2z1z', riichiAt: 3, doraIndicator: '7z', claimSafest: '1p' },
  { id: 'doraRaises', hand: '1356m678p34688s2p6z', riichiPond: '4m9p2z5s', riichiAt: 3, doraIndicator: '7s', claimSafest: '1m' },
  { id: 'halfSuji', hand: '34567m34567p3457s', riichiPond: '2p9s1z7z9m', riichiAt: 4, doraIndicator: '9m', claimSafest: '6m5p' },
]
