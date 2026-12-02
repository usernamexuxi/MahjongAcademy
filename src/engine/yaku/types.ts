import type { WinContext } from './context'

export type YakuId =
  | 'riichi'
  | 'doubleRiichi'
  | 'ippatsu'
  | 'menzenTsumo'
  | 'tanyao'
  | 'pinfu'
  | 'iipeikou'
  | 'yakuhaiSeat'
  | 'yakuhaiRound'
  | 'haku'
  | 'hatsu'
  | 'chun'
  | 'haitei'
  | 'houtei'
  | 'rinshan'
  | 'chankan'
  | 'sanshoku'
  | 'sanshokuDoukou'
  | 'ittsu'
  | 'sanankou'
  | 'sankantsu'
  | 'toitoi'
  | 'ryanpeikou'
  | 'chiitoitsu'
  | 'honitsu'
  | 'chinitsu'
  | 'chanta'
  | 'junchan'
  | 'honroutou'
  | 'shousangen'
  | 'kokushi'
  | 'suuankou'
  | 'daisangen'
  | 'shousuushii'
  | 'daisuushii'
  | 'tsuuiisou'
  | 'chinroutou'
  | 'ryuuiisou'
  | 'chuuren'
  | 'suukantsu'
  | 'tenhou'
  | 'chiihou'

export interface YakuDef {
  id: YakuId
  han: number
  /** null 이면 멘젠 한정 역이라 울면 성립하지 않는다. */
  openHan: number | null
  yakuman?: 1 | 2
  /** 역패처럼 개수만큼 판이 붙는 역은 개수를 돌려준다. */
  detect(ctx: WinContext): boolean | number
}

export interface DetectedYaku {
  id: YakuId
  han: number
  yakuman: number
}
