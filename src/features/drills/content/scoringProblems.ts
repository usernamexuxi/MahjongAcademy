import type { FixedScoringProblem } from './types'

// 점수표(자 론 2판 30부 2000, 3판 30부 3900, 3판 25부 3200, 4판 30부 7700, 친 4판 40부 만관 12000,
// 1판 50부 친 론 2400, 자 쯔모 3판 20부 700·1300, 친 쯔모 3판 30부 2000 올, 하네만 3000·6000)와 대조한 값이다.
// 시험이 장면을 엔진에 넣어 판·부·점수가 주장과 같은지 확인한다.
export const SCORING_PROBLEMS: readonly FixedScoringProblem[] = [
  {
    id: 'riichiPinfuRon',
    scene: { hand: '123456m678p2399s', win: '4s', tsumo: false, riichi: 'riichi', seatWind: 'west', roundWind: 'east', doraIndicator: '9p' },
    claim: { han: 2, fu: 30, points: 2000 },
  },
  {
    id: 'pinfuTsumo',
    scene: { hand: '23478m567p345s66s', win: '6m', tsumo: true, seatWind: 'south', roundWind: 'east', doraIndicator: '1p' },
    claim: { han: 3, fu: 20, points: 2700 },
  },
  {
    id: 'hakuWithDora',
    scene: {
      hand: '234m67p345s88s',
      win: '5p',
      melds: [{ type: 'pon', tiles: '555z' }],
      tsumo: false,
      seatWind: 'north',
      roundWind: 'east',
      doraIndicator: '7s',
    },
    claim: { han: 3, fu: 30, points: 3900 },
  },
  {
    id: 'dealerTsumo',
    scene: { hand: '234m345p55p46s888s', win: '5s', tsumo: true, seatWind: 'east', roundWind: 'east', doraIndicator: '2p' },
    claim: { han: 3, fu: 30, points: 6000 },
  },
  {
    id: 'chiitoitsu',
    scene: { hand: '1155m3399p4477s2z', win: '2z', tsumo: false, riichi: 'riichi', seatWind: 'west', roundWind: 'south', doraIndicator: '5z' },
    claim: { han: 3, fu: 25, points: 3200 },
  },
  {
    id: 'fiftyFu',
    scene: { hand: '111m13p456s789s55z', win: '2p', tsumo: false, riichi: 'riichi', seatWind: 'east', roundWind: 'east', doraIndicator: '3z' },
    claim: { han: 1, fu: 50, points: 2400 },
  },
  {
    id: 'honitsuOpen',
    scene: {
      hand: '12345678m11z',
      win: '9m',
      melds: [{ type: 'pon', tiles: '777z' }],
      tsumo: false,
      seatWind: 'south',
      roundWind: 'east',
      doraIndicator: '3p',
    },
    claim: { han: 4, fu: 30, points: 7700 },
  },
  {
    id: 'dealerMangan',
    scene: { hand: '123m123p12s456p77z', win: '3s', tsumo: false, riichi: 'riichi', seatWind: 'east', roundWind: 'east', doraIndicator: '9m' },
    claim: { han: 4, fu: 40, points: 12000 },
  },
  {
    id: 'redFiveHaneman',
    scene: { hand: '234m40p22678s789p', win: '6p', tsumo: true, riichi: 'riichi', seatWind: 'south', roundWind: 'east', doraIndicator: '1s' },
    claim: { han: 6, fu: 20, points: 12000 },
  },
]
