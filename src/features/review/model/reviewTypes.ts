import type { DangerTier } from '../../../ai/danger'
import type { MatchState } from '../../../engine/game/match'
import type { RoundAction, Seat } from '../../../engine/game/types'
import type { PlayerView } from '../../../engine/game/view'
import type { Tile, TileKind } from '../../../engine/tiles/tile'
import type { CoachAdvice } from '../../teach'

/**
 * 내가 고른 한 번. 뷰는 그 순간 내가 볼 수 있던 것만 담는다 — 평가가 국이 끝난 뒤 공개된 정보
 * (남의 손패·뒷도라)로 나를 탓하지 않게 한다.
 */
export interface Decision {
  view: PlayerView
  action: RoundAction
  /** 시간 제한이 다 되어 화면이 대신 한 행동. 내 판단이 아니라 평가·실수에서 뺀다. */
  timedOut: boolean
}

export interface RoundRecord {
  /** 대국 안에서 몇 번째 국인가(0부터, 본장 포함). */
  index: number
  decisions: Decision[]
  /** 국이 끝난 순간의 대국. 끝나기 전이면 null. 국이 끝나면 모든 패가 공개되므로 결과 풀이에 쓴다. */
  end: MatchState | null
}

export interface MatchRecord {
  rounds: RoundRecord[]
}

/** 버린 뒤의 손: 샹텐과 유효패 장수(보이는 패를 뺀 남은 장수). */
export interface DiscardOutlook {
  kind: TileKind
  shanten: number
  incoming: number
}

export type CallAdviceType = 'win' | 'call' | 'pass'

/** 울기·화료 판단의 간단한 기준. neutral 은 손 모양에 달려 평가하지 않는다. */
export type CallReason = 'win' | 'yakuhai' | 'keepMenzen' | 'openHand' | 'kan'

export interface CallAdvice {
  advice: CallAdviceType | null
  reason: CallReason
}

export type TurnReview =
  | {
      type: 'discard'
      /** 이 국에서 내 몇 번째 차례인가(1부터). */
      number: number
      decision: Decision
      tile: Tile
      riichi: boolean
      /** 리치 중이면 고를 것이 없어 null. */
      advice: CoachAdvice | null
      mine: DiscardOutlook
      best: DiscardOutlook | null
      agrees: boolean | null
    }
  | { type: 'call'; number: number; decision: Decision; advice: CallAdvice; agrees: boolean | null }

export type Mistake =
  | { type: 'missedWin'; turn: number }
  | { type: 'dealInWithGenbutsu'; turn: number; tile: TileKind; riichiSeat: Seat; safe: TileKind[] }
  /** 현물은 없었지만 위험도 모델로 더 안전한 단계(saferTier)의 패가 손에 있었다. */
  | { type: 'dealInSafer'; turn: number; tile: TileKind; riichiSeat: Seat; tier: DangerTier; safer: TileKind[]; saferTier: DangerTier }
  | { type: 'shantenLoss'; turn: number; mine: number; best: number }

export interface RoundReview {
  index: number
  end: MatchState
  turns: TurnReview[]
  /** 코치와 비교할 수 있었던 차례 수와 그중 같았던 수. */
  judged: number
  agreed: number
  mistakes: Mistake[]
}
