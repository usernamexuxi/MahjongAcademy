import type { YakuId } from '../../../engine/yaku/types'
import type { WinScene } from './types'

const BASE = { seatWind: 'south', roundWind: 'east', tsumo: false } as const

// 평범한 리치·핑후형 손. 손 모양과 상관없는 상황 역(일발·해저 등)은 이 손에 상황만 바꿔 보여 준다.
const PLAIN = { ...BASE, hand: '123m456p789s23s55p', win: '1s' } as const

const ron = (hand: string, win: string): WinScene => ({ ...BASE, hand, win })
const tsumo = (hand: string, win: string): WinScene => ({ ...BASE, hand, win, tsumo: true })

/** 역마다 그 역이 실제로 붙는 화료 장면. 시험이 엔진에 넣어 그 역이 나오는지 확인한다. */
export const YAKU_EXAMPLES: Record<YakuId, WinScene> = {
  riichi: { ...PLAIN, riichi: 'riichi' },
  doubleRiichi: { ...PLAIN, riichi: 'double' },
  ippatsu: { ...PLAIN, riichi: 'riichi', special: ['ippatsu'] },
  menzenTsumo: { ...PLAIN, tsumo: true },
  tanyao: ron('234m456p678s34s55p', '2s'),
  pinfu: { ...PLAIN, win: '4s' },
  iipeikou: ron('112233m456p789s5p', '5p'),
  yakuhaiSeat: ron('123m456p789s222z5s', '5s'),
  yakuhaiRound: ron('123m456p789s111z5s', '5s'),
  haku: ron('123m456p789s555z5s', '5s'),
  hatsu: ron('123m456p789s666z5s', '5s'),
  chun: ron('123m456p789s777z5s', '5s'),
  haitei: { ...PLAIN, tsumo: true, special: ['haitei'] },
  houtei: { ...PLAIN, special: ['houtei'] },
  rinshan: { ...BASE, hand: '123m456p23s55p', win: '1s', melds: [{ type: 'ankan', tiles: '8888m' }], tsumo: true, special: ['rinshan'] },
  chankan: { ...PLAIN, special: ['chankan'] },
  sanshoku: ron('123m123p12s456s99m', '3s'),
  sanshokuDoukou: ron('222m222p222s456s9m', '9m'),
  ittsu: ron('123456789m23p55s', '1p'),
  sanankou: ron('111m333p555s68s99m', '7s'),
  sankantsu: {
    ...BASE,
    hand: '68s99m',
    win: '7s',
    melds: [
      { type: 'ankan', tiles: '1111m' },
      { type: 'minkan', tiles: '3333p' },
      { type: 'ankan', tiles: '5555s' },
    ],
  },
  toitoi: {
    ...BASE,
    hand: '444s999m5z',
    win: '5z',
    melds: [
      { type: 'pon', tiles: '222m' },
      { type: 'pon', tiles: '777p' },
    ],
  },
  ryanpeikou: ron('112233m556677p9s', '9s'),
  chiitoitsu: ron('1155m3399p4477s2z', '2z'),
  honitsu: ron('123m345m789m111z5m', '5m'),
  chinitsu: ron('223344m567m888m9m', '9m'),
  chanta: ron('123m789p123s99s11z', '1z'),
  junchan: ron('123m789p123s99s99m', '9m'),
  honroutou: {
    ...BASE,
    hand: '111s99s11z',
    win: '9s',
    melds: [
      { type: 'pon', tiles: '111m' },
      { type: 'pon', tiles: '999p' },
    ],
  },
  shousangen: ron('555z666z77z123m45p', '3p'),
  kokushi: ron('19m19p19s1234567z', '1m'),
  suuankou: tsumo('111m333p555s777s9m', '9m'),
  daisangen: ron('555z666z777z123m4p', '4p'),
  shousuushii: ron('111z222z333z44z12m', '3m'),
  daisuushii: ron('111z222z333z444z5m', '5m'),
  tsuuiisou: ron('111z222z555z666z7z', '7z'),
  chinroutou: ron('111m999m111p999p1s', '1s'),
  ryuuiisou: ron('223344s666s888s6z', '6z'),
  chuuren: ron('1112345678999m', '5m'),
  suukantsu: {
    ...BASE,
    hand: '5s',
    win: '5s',
    melds: [
      { type: 'ankan', tiles: '1111m' },
      { type: 'minkan', tiles: '2222p' },
      { type: 'ankan', tiles: '3333s' },
      { type: 'minkan', tiles: '7777p' },
    ],
  },
  tenhou: { ...PLAIN, seatWind: 'east', tsumo: true, special: ['firstTurn'] },
  chiihou: { ...PLAIN, tsumo: true, special: ['firstTurn'] },
}
