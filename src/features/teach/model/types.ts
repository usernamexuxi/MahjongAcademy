import type { Seat } from '../../../engine/game/types'
import type { TileKind } from '../../../engine/tiles/tile'
import type { CallEvent } from '../../../shared/lib/callEvents'
import type { CoachAdvice } from './coach'

/** 모양은 완성인데 역이 없을 때, 흔한 역이 왜 안 되는지. */
export type NoYakuReason =
  | { type: 'openHand' }
  | { type: 'noRiichi' }
  | { type: 'ronNotTsumo' }
  | { type: 'notPinfu' }
  | { type: 'yaochuBlocksTanyao'; kinds: TileKind[] }
  | { type: 'kuitanOff' }
  | { type: 'noYakuhai' }

/** 후리텐의 원인. 사람이 알 수 있는 것은 자기 버림패와 자기 리치 여부다. */
export type FuritenCause = { type: 'discarded'; kinds: TileKind[] } | { type: 'passed' } | { type: 'riichi' }

/** 지금 보이는 버튼 하나의 뜻. 같은 뜻의 버튼(빨간 5 여부만 다른 퐁)은 한 번만 설명한다. */
export type CallOption =
  | { type: 'chi'; from: Seat; called: TileKind; own: [TileKind, TileKind] }
  | { type: 'pon' | 'daiminkan'; called: TileKind }
  | { type: 'ankan' | 'kakan'; kind: TileKind }
  | { type: 'ron' | 'tsumo' | 'kyuushu' | 'pass' }

/** 대기패 하나로 화료하면 역이 있는가. 쯔모는 멘젠쯔모가 붙을 수 있어 따로 본다. */
export interface WaitOutlook {
  kind: TileKind
  ron: boolean
  tsumo: boolean
}

export type TeachNote =
  | { type: 'noYaku'; tile: TileKind; by: 'tsumo' | 'ron'; open: boolean; reasons: NoYakuReason[] }
  | { type: 'furiten'; tile: TileKind; cause: FuritenCause }
  | { type: 'option'; option: CallOption }
  | { type: 'callBreaksMenzen' }
  | { type: 'callLosesYaku'; option: CallOption }
  | { type: 'chiOnlyFromKami'; seat: Seat; tile: TileKind }
  | { type: 'tenpai'; waits: WaitOutlook[]; riichiHelps: boolean; furiten: TileKind[] }
  | { type: 'riichi' }
  | { type: 'dora' }
  | { type: 'called'; event: CallEvent }
  | { type: 'coach'; advice: CoachAdvice }
  | { type: 'coachDiffers'; advice: CoachAdvice }
