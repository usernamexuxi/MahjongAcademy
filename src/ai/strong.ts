import type { RoundAction } from '../engine/game/types'
import type { PlayerView } from '../engine/game/view'
import type { Tile } from '../engine/tiles/tile'
import { foldKinds, pushKinds, shouldFold, type DefensePolicy } from './defense'
import { candidateKinds, decideResponse, kanAction, pick, tileToDiscard, type Discard } from './normal'

/** 강한·최강 AI 가 상황마다 다르게 쓰는 판단. */
export interface StrongJudgement {
  defense: DefensePolicy
  allowChi: boolean
  /** 고른 패로 리치할 수 있을 때 리치하는가. */
  riichi(view: PlayerView, tile: Tile): boolean
  /** 남의 타패에 울지 정한다(접지 않을 때만 부른다). 없으면 역이 확정되는 울음만 한다. */
  respond?(view: PlayerView): RoundAction
}

/** 2샹텐 이상이거나, 1샹텐인데 도라·역패가 하나도 없으면 접는다. */
export const STRONG_DEFENSE: DefensePolicy = { foldShanten: 2, minPushValue: 1 }

const STRONG: StrongJudgement = { defense: STRONG_DEFENSE, allowChi: true, riichi: () => true }

function decideDiscard(view: PlayerView, rng: () => number, judgement: StrongJudgement, fold: boolean): RoundAction {
  const discards = view.legal.filter((action): action is Discard => action.type === 'discard')
  const plain = discards.filter((action) => !action.riichi)
  const kinds = candidateKinds(view, plain)
  const chosen = fold ? foldKinds(view, kinds) : pushKinds(view, kinds)
  const tile = tileToDiscard(view, plain, pick(chosen, rng))
  const plainAction = plain.find((action) => action.tileId === tile.id)
  if (plainAction === undefined) throw new Error('고른 패의 타패 선택지가 없습니다')
  const riichi = discards.find((action) => action.riichi && action.tileId === tile.id)
  return riichi !== undefined && judgement.riichi(view, tile) ? riichi : plainAction
}

function decideOwnTurn(view: PlayerView, rng: () => number, judgement: StrongJudgement): RoundAction {
  if (view.riichi[view.seat] !== 'none') {
    const discard = view.legal.find((action) => action.type === 'discard')
    if (discard === undefined) throw new Error('리치 중인데 타패 선택지가 없습니다')
    return discard
  }
  const fold = shouldFold(view, judgement.defense)
  // 접는 중에 깡하면 리치한 상대에게 새 도라만 늘려 준다.
  const kan = fold ? undefined : kanAction(view)
  return kan ?? decideDiscard(view, rng, judgement, fold)
}

/** 판단 기준을 받아 결정한다. 접는 중이면 울지 않고, 언제나 view.legal 의 원소를 돌려준다. */
export function decideWithJudgement(view: PlayerView, rng: () => number, judgement: StrongJudgement): RoundAction {
  const win = view.legal.find((action) => action.type === 'tsumo' || action.type === 'ron')
  if (win !== undefined) return win
  const pass = view.legal.find((action) => action.type === 'pass')
  if (pass === undefined) return decideOwnTurn(view, rng, judgement)
  if (shouldFold(view, judgement.defense)) return pass
  return judgement.respond?.(view) ?? decideResponse(view, judgement.allowChi)
}

/**
 * 강한 AI. 보통 AI 의 효율에 수비를 더한다: 리치·울음 셋인 상대가 있을 때 손이 멀거나 값이 없으면
 * 위험도 모델로 가장 안전한 패를 버리고, 맞설 때도 샹텐을 지키는 패 중 가장 안전한 것을 고른다.
 */
export function decideStrong(view: PlayerView, rng: () => number): RoundAction {
  return decideWithJudgement(view, rng, STRONG)
}
